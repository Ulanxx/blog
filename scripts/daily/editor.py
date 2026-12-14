"""可离线重放的选题规则与中文阅读练习。外部文字只进入标题和短引文。"""
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from difflib import SequenceMatcher
from urllib.parse import unquote
import re

from sources import key, verify

# 主题、书签、匹配词、导读、可复现的小练习
TOPICS = [
    ("接口迁移", "编程工具", r"deprecat|breaking change|停止支持|废弃|弃用",
     "迁移时先区分哪些接口已经移除、哪些仍在过渡期。尤其要留意旧示例里还有哪些调用方式会产生警告。",
     "在临时项目里保存一份现有调用的输出，升级依赖后重放同一输入。比较字段、事件顺序和错误处理，再决定哪些调用需要调整。"),
    ("知识库", "Agent 实践", r"知识库|(?<!向量)检索|retrieval|\bRAG\b",
     "检索结果排在第一位，能直接用来回答问题吗？先看资料的适用范围，再看回答有没有引错版本。",
     "放入两份日期不同的报销规则，用同一个问题分别询问现在和去年。记录助手引用了哪一段，以及它如何解释差异。"),
    ("长任务", "Agent 实践", r"多.?agent|多智能体|multi.?agent|编排|orchestrat|工作流|workflow",
     "几个助手协作时，最容易漏掉的细节是交接。读到分工设计时，留意谁决定一道工序已经结束。",
     "让一个助手从三张虚构名片中提取联系人，再交给另一个助手去重。故意漏掉一行，看看哪个环节能发现，重跑会不会多出一条。"),
    ("语音交互", "语音技术", r"语音|音频|speech|audio|voice",
     "听清一句话和听出说话人改了主意，是两种能力。读语音更新时可以分开考察。",
     "录一句“周二，等一下，改到周三”，分别放在安静和有背景声的环境里播放。比较转写文本与最终写入日历的日期。"),
    ("持续集成", "编程工具", r"CircleCI|CI/CD|自动化测试|持续集成|continuous integration",
     "自动挑选测试用例可以缩短等待时间，代价取决于漏掉了哪些回归。读到节省比例时，先看有没有和全量测试对照。",
     "从最近五次合并中各取一个提交，分别运行筛选出的用例和完整套件。对照两组失败清单，再算节省了多少分钟。"),
    ("向量搜索", "模型与数据", r"向量检索|向量搜索|向量数据库|vector search",
     "把向量和业务数据放在一起后，查询经常还要附带日期、地区等过滤条件。可以观察这些条件会不会改变结果的排序。",
     "准备十份标题相似、有效期不同的虚构说明书。先按语义取前三条，再限定有效期重查，核对正确版本有没有进入前三。"),
    ("开发工具", "编程工具", r"编程|开发者|代码|测试|codex|claude.code|gemini-cli|vscode|coding|debug|pull request",
     "看开发工具的实际收益，可以从代码审查开始。把生成时间、验证时间和返工时间分别记下来。",
     "选一个已有回归测试的小问题，把工具生成的补丁放进干净分支。跑完原测试，再加一个边界用例，记录需要人工修改的行数。"),
    ("推理成本", "模型与数据", r"推理引擎|推理加速|算力|混推|吞吐|延迟|inference|latency|cache|vllm|sglang",
     "一组加速数据能否用在自己的服务上，取决于请求长度、并发和硬件条件。先找出原文测量的是哪一段时间。",
     "用相同的一组长短输入分别跑单请求和并发请求。单列首字等待和总耗时，再看最慢的几次发生在哪组。"),
    ("工具调用", "Agent 实践", r"工具调用|tool.call|function.call|\bmcp\b",
     "工具返回超时，可能是请求没到，也可能是回执晚了。阅读接口设计时，留意调用记录能否区分这两种情况。",
     "用本地模拟工具写入一条带编号的备忘。让第一次调用写完后超时，再用同一编号重试，检查最后留下几条。"),
    ("图像与视频", "模型与数据", r"图像|视频生成|音视频|多模态|multimodal|image|video",
     "一张漂亮的样图很难说明模型能否忠实保留细节。读多模态案例时，先找能够逐项核对的约束。",
     "准备一张有三种颜色、两组数字的简单图表。每轮只改一个数字，检查模型能否找出变化，并保持对其他位置的描述一致。"),
    ("模型评测", "模型与数据", r"评测|评估|benchmark|evaluat|数学|定理|猜想|推理能力",
     "平均成绩会把不同类型的错误混在一起。可以顺着原文追问，失败案例集中在哪一步，答案有没有独立的核验方法。",
     "给同一道可验证的问题换三种说法，固定答案判定规则。把结果分成读错题、算错和输出格式不合格三类。"),
    ("机密计算", "Agent 实践", r"机密计算|confidential computing",
     "读这类方案时，可以画出数据从输入到输出的路径，逐段标注哪些组件需要读到原文，以及日志究竟记录了什么。",
     "用虚构工单里的唯一标记做一次测试。在自己可查看的任务记录和导出结果中搜索该标记，核对实际保存范围是否符合预期。"),
    ("智能体", "Agent 实践", r"智能体|agent|助手|dify|langgraph",
     "读智能体案例时，值得区分计划里写了什么、实际做了什么，以及最后留下了哪些可以检查的结果。",
     "把三条模拟需求交给助手整理成表格，故意在中途打断一次。恢复后逐条核对输入编号、输出行数和重复记录。"),
    ("模型选择", "模型与数据", r"模型|LLM|GPT[-‑]|Gemini|Claude|DeepSeek|Qwen|transformers|ollama|fine.tun|training|language model",
     "模型选择往往取决于最常见的任务。读能力介绍时，可以先圈出和自己输入长度、语言及输出格式相近的例子。",
     "从常用任务里各选一条短问答、长文提取和表格整理。隐藏模型名称后按同一标准打分，同时记下完成时间。"),
    ("团队协作", "团队协作", r"团队|协作|组织智能|办公|企业|AI.Native|生产力",
     "团队引入 AI 之后，节省的起草时间有时会转移到审阅环节。读案例时，留意谁负责确认最终结果。",
     "用一份虚构会议记录试做两版纪要，一版人工整理，一版由助手起草后复核。核对责任人、截止日期和遗漏项，记录总用时。"),
]
BLOCK = re.compile(r"(?i)传闻|消息称|爆料|据传|或将|碾压|离大谱|猜想|代数独立|招聘|广告|报名|抽奖|促销|折扣|融资|销量|早报|谣言|暴力|色情|博彩|漏洞|攻击|武器|医疗|药物|投资|股价|[<>{}]|https?://|@\w")
AI = re.compile(r"(?i)(?<![a-z])ai(?![a-z])|智能体|agent|大模型|GPT|LLM|机器学习|深度学习|神经网络|人工智能|Gemini|OpenAI|Claude|DeepSeek|Qwen|机器视觉|机器人|多模态")


def topic_for(a):
    if not 4 <= len(a.title) <= 135 or BLOCK.search(a.title):
        return None
    github = a.url.startswith("https://github.com/")
    if not github and a.publisher != "arXiv" and not AI.search(a.publisher + " " + a.title + " " + a.description[:80]):
        return None
    for text in ((a.description[:180], a.title) if github else (a.title,)):
        for topic in TOPICS:
            if re.search(topic[2], text, re.I):
                return topic
    return None


def duplicate(title, previous):
    # 跨语言标题仍能识别相同的型号与版本。
    versions = re.findall(r"[a-zA-Z]{2,}[ ‑-]*[0-9]+(?:\.[0-9]+)+", title)
    if any(key(version) in old for old in previous for version in versions):
        return True
    title = key(title.split("｜")[0])
    return any(SequenceMatcher(None, title, old).ratio() >= 0.77 for old in previous if abs(len(title)-len(old)) <= 25)


def select(candidates, urls, previous, check=verify):
    valid = []
    for a in candidates:
        topic = topic_for(a)
        if topic and unquote(a.url).rstrip("/") not in urls and not duplicate(a.title, previous):
            valid.append((a, topic))
    selected, topics, publishers = [], set(), set()
    # 先看各家最新一条，再用同一来源的其他主题补足。
    ranked = []
    counts = {}
    for a, topic in valid:
        count = counts.get(a.publisher, 0)
        ranked.append((count, a, topic))
        counts[a.publisher] = count + 1
    valid = [(a, topic) for _, a, topic in sorted(ranked, key=lambda row: row[0])]
    with ThreadPoolExecutor(5) as pool:
        for start in range(0, min(35, len(valid)), 7):
            batch = valid[start:start+7]
            checks = list(pool.map(check, [a for a, _ in batch]))
            for diverse in (True, False):
                for (a, topic), description in zip(batch, checks):
                    if description is None or topic[0] in topics or (diverse and a.publisher in publishers):
                        continue
                    if sum(item.publisher == a.publisher for item, _ in selected) >= 2 and len(publishers) > 1:
                        continue
                    if duplicate(a.title, previous) or unquote(a.url).rstrip("/") in urls:
                        continue
                    selected.append((replace(a, description=description), topic))
                    previous.add(key(a.title))
                    urls.add(unquote(a.url).rstrip("/"))
                    publishers.add(a.publisher)
                    topics.add(topic[0])
                    if len(selected) == 5:
                        return selected
            if len(selected) >= 3 and len(publishers) >= 2:
                break
    if len(selected) < 3:
        raise RuntimeError("fewer than three verified topics; no publication")
    return selected


def compose(day, selected):
    items = []
    for a, (topic, category, _, guide, advice) in selected:
        note = ""
        if a.description and not BLOCK.search(a.description):
            chinese = re.search("[一-龥]", a.description)
            snippet = a.description[:55] if chinese else " ".join(a.description.split()[:22])
            if 10 <= len(snippet) <= 190 and snippet not in a.title:
                suffix = "…" if len(snippet) < len(a.description) else ""
                note = f"{a.publisher} 原文摘录「{snippet}{suffix}」 "
        items.append(dict(href=a.url, title=a.publisher + " · " + a.title,
                          date=a.published.date().isoformat(), category=category,
                          heading=topic + " · " + a.title.split("｜")[0][:135],
                          body=note + guide, advice=advice))
    themes = [topic[0] for _, topic in selected]
    publishers = "、".join(dict.fromkeys(a.publisher for a, _ in selected))
    headline = selected[0][0].title.split("｜")[0].split("丨")[0]
    if len(headline) > 40 or not re.search("[一-龥]", headline):
        headline = f"从{themes[0]}到{themes[-1]}，今天值得做的{len(items)}个实验"
    else:
        headline += f" 等 {len(items)} 篇"
    return dict(date=day, title="AI 每日精选 · " + headline,
                summary=f"今天从{publishers}选了{len(items)}篇原文，关注{'、'.join(themes)}。每篇附一个可以自己验证的小练习。",
                items=items)
