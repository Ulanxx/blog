"""Only the reviewed examples below run on the server. Drafts are always data."""
import json
import subprocess
from datetime import date, timedelta
from xml.etree import ElementTree

from audit import public

CASES = [
    ("工具同时返回，为什么摘要里的人名换了位置？",
     "让两个查询按相反顺序完成，用同一批回执对照数组位置与调用编号。这个实验可以给并行 Agent 补一条回归测试。",
     "助手先查甲组的值班人，再查乙组。乙组的数据命中缓存，回得更快。两条结果都正确，拼出的值班表却可能恰好写反。要定位问题，先把网络拿掉，只保留两条按完成顺序排列的回执。",
     """const requests = ["甲组", "乙组"];
const done = [{id:"乙组", name:"小叶"}, {id:"甲组", name:"小林"}];
const byId = new Map(done.map(x => [x.id, x.name]));
for (const [i,id] of requests.entries())
  console.log(id, done[i].name, byId.get(id));""",
     "甲组 小叶 小林\n乙组 小林 小叶",
     "第二列直接按位置取值，第三列先按编号建表。把 done 倒过来再跑，第三列应保持原样。将第二条回执删去，会看到缺失值，这时应该保留待处理状态。实际协议要为每次调用分配唯一编号，同一组连续查询两次也能区分。",
     "Array 与 Map", "https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Map"),
    ("一行中文日志被切成两段，乱码是在哪一步出现的？",
     "流式输出偶尔冒出替换字符。用三个字节就能复现，还能区分传输丢失和解码时机错误。",
     "把工具输出分块交给前端时，一个块的末尾可能只装下某个汉字的第一个字节。单看每个块都像坏数据。把发送端换成一段固定字节序列，检查丢失发生在解码之前还是之后。",
     """const bytes = new TextEncoder().encode("云");
const parts = [bytes.slice(0,1), bytes.slice(1)];
console.log(Array.from(bytes).join(","));
console.log(parts.map(p => new TextDecoder().decode(p)).join(""));
const d = new TextDecoder();
console.log(parts.map(p => d.decode(p, {stream:true})).join("") + d.decode());""",
     "228,186,145\n���\n云",
     "两次解码读到的字节完全相同。第一种做法每块都宣告输入结束，第二种保留尚未拼完的字节。最后一次空调用负责冲刷缓冲区。试着删掉尾块再运行，完整字符就恢复不了。这也是断流测试需要单独覆盖的分支。",
     "TextDecoder.decode", "https://developer.mozilla.org/zh-CN/docs/Web/API/TextDecoder/decode"),
    ("配置里明明写了零次重试，程序怎么还会再跑？",
     "用四个输入检查默认值写法，让显式禁用、字段缺失和非法参数各走各的分支。",
     "给工具执行器配置一个默认重试次数很容易。难点是让值班同学在一次临时任务里真正关掉重试。把配置加载缩到只剩一行表达式，就能看出零值在什么地方被改掉。",
     """for (const n of [undefined, null, 0, 1]) {
  console.log(String(n), n || 3, n ?? 3);
}""",
     "undefined 3 3\nnull 3 3\n0 3 0\n1 1 1",
     "只看普通正整数，两种写法完全一致。第三行才暴露问题。还可以把输入改为负数、空字符串和字符串形式的零。空值合并只处理缺省情况，类型和上下界仍应在读取配置时检查。最后用计数器确认总调用数包含首次执行。",
     "空值合并运算符", "https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing"),
    ("同一时刻，定时任务和读者为什么看到了两天的文章？",
     "选取跨过北京时间零点的相邻两秒，对照 UTC 日期和本地期号，复现看似随机的重复发布。",
     "写入时使用服务器所在时区，查重时直接截取 ISO 时间戳前十位，这种组合在白天常常通过测试。只需在零点附近固定两个输入，就能验证期号的计算是否一致。",
     """const fmt = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Shanghai"});
for (const iso of ["2026-01-01T15:59:59Z", "2026-01-01T16:00:00Z"])
  console.log(iso.slice(0,10), fmt.format(new Date(iso)));""",
     "2026-01-01 2026-01-01\n2026-01-01 2026-01-02",
     "第二行左侧日期没有动，右侧已经进入次日。把这两组输入同时喂给文件命名、缓存键和补发判断，逐处比较。系统中还有一种时间需要保留原样，那就是原作者给出的发布日期，不能跟着读者时区重新编号。",
     "日期格式化", "https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat"),
    ("批量读取资料时，一个失败请求会遮住多少结果？",
     "固定两次成功和一次失败，比较两种等待策略，给允许部分完成的采集任务设计验收条件。",
     "三个来源里有一个暂时不可用。需要先判断任务是否允许缺一份材料。试着把成功内容与失败原因放进同一张结果表，看看何时值得只重试其中一项。",
     """const jobs = [Promise.resolve("A"), Promise.reject(Error("B")), Promise.resolve("C")];
try { await Promise.all(jobs); } catch (e) { console.log(e.message); }
const rows = await Promise.allSettled(jobs);
console.log(rows.map(x => x.status).join(","));""",
     "B\nfulfilled,rejected,fulfilled",
     "第一次等待只能从异常里直接看到 B。第二次保留了各项的状态，能按原索引定位失败来源。这里重复等待的是同一组 Promise，调用没有重新发起。若数据必须来自同一个版本的快照，还需要核对版本号才能合并。",
     "Promise.allSettled", "https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled"),
    ("工具参数保存再读回，哪些字段消失了？",
     "一组相同的空值分别放入对象与数组，检查序列化怎样改变下一轮模型能看到的输入。",
     "调试面板里能看到一个键，持久化记录里却找不到它。恢复任务时，如果缺省值和显式清空表示不同意图，就要在序列化前把两种操作分开表示。",
     """const a = {owner:undefined, due:null};
console.log(Object.keys(a).join(","));
console.log(JSON.stringify(a));
console.log(JSON.stringify([undefined,null]));""",
     'owner,due\n{"due":null}\n[null,null]',
     "对象中 owner 消失了，数组中对应位置却保留下来并变成空值。给更新协议增加显式的操作字段，再用写入、清空、保持不变三组输入做往返测试。断言最终状态时也要检查字段是否存在。",
     "JSON.stringify", "https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify"),
]


def experiment(day, titles):
    for title, summary, intro, code, expected, note, ref, url in CASES:
        if title in titles:
            continue
        output = subprocess.check_output(["node", "--input-type=module", "-e", code],
                                         text=True, timeout=8).strip()
        if output != expected:
            raise RuntimeError("unexpected experiment result")
        body = (intro + "\n\n## 把输入固定下来\n\n将下面的代码保存为 `case.mjs`"
                + "，在装有 Node.js 22 或更新版本的终端执行 `node case.mjs`"
                + "。输入全部是虚构样例，不需要联网或调用模型。\n\n~~~js\n" + code
                + "\n~~~\n\n## 对照运行结果\n\n服务器运行同一段代码得到以下输出。\n\n~~~text\n"
                + output + "\n~~~\n\n" + note + "\n\n进一步阅读 [" + ref + "](" + url + ")。")
        return dict(date=day, kind="original", title=title, summary=summary, body=body)
    return package_experiment(day, titles)


def feed_experiment(day):
    # 离线持续数周后，用当天实际数据重测，保留可复现输入。
    root = ElementTree.fromstring(public("/feed.xml"))
    first = date.fromisoformat(day) - timedelta(days=14)
    links = [i.findtext("link").split("/")[-1] for i in root.findall(".//item")
             if "/blog/ai-daily-" in i.findtext("link", "")]
    sample = [s[-10:] for s in links if first.isoformat() <= s[-10:] < day]
    expected = [(first + timedelta(days=i)).isoformat() for i in range(14)]
    if len(sample) < 2:
        raise RuntimeError("insufficient public sample")
    gaps = sorted(set(expected) - set(sample))
    repeated = len(sample) - len(set(sample))
    title = f"从 RSS 核对连续出刊记录，{day} 的十四天样本"
    summary = f"订阅源中读到 {len(sample)} 条记录，涉及 {len(set(sample))} 个日期。把缺少的日期和重复条目分别计算。"
    body = f"""## 先确定时间窗口

取北京时间 {first} 起、{day} 之前的十四个自然日。只取本站 AI 每日精选永久链接末尾的日期，排除原创文章。今天还可能有稿件正在发布，因此不把它算进分母。

## 用本期真实样本复算

复制以下程序，在 Python 3 中运行。输入已经固定，之后订阅源新增记录也不会改变这次结果。

~~~python
from datetime import date, timedelta
start = date.fromisoformat("{first}")
rows = {json.dumps(sample)}
expected = {{str(start + timedelta(days=n)) for n in range(14)}}
print(sorted(expected - set(rows)))
print(len(rows) - len(set(rows)))
~~~

缺少的日期为 {('、'.join(gaps) or '零个')}，重复的条目有 {repeated} 条。先把第一个日期复制一遍再删掉最后一个日期，记录总数保持不变，观察两个输出能否同时发现异常。

## 读数的边界

一次抓取只能说明[订阅源](/feed.xml)在这个时刻列出了什么。若窗口存在缺口，再打开[每日精选](/daily)逐日核对。列表和正文都在的日期应先排查订阅源的截断与缓存，直接补发可能制造第二条记录。"""
    return dict(date=day, kind="original", title=title, summary=summary, body=body)


def package_experiment(day, titles):
    """Compare fresh public release metadata without downloading or running packages."""
    from audit import read
    from statistics import median
    import re

    packages = ["openai", "anthropic", "langgraph", "transformers", "pydantic-ai",
                "google-genai", "llama-index-core", "openai-agents", "mcp", "tiktoken",
                "litellm", "sentence-transformers", "datasets", "tokenizers", "gradio", "vllm"]
    offset = sum("个版本的发布时间" in title for title in titles) % len(packages)
    for name in (packages[offset:] + packages[:offset])[:4]:
        try:
            versions = json.loads(read("https://pypi.org/pypi/" + name + "/json"))["releases"]
            pairs = []
            for number, files in versions.items():
                if re.fullmatch(r"\d+\.\d+\.\d+", number):
                    times = [f["upload_time_iso_8601"] for f in files if not f["yanked"]]
                    if times:
                        pairs.append((min(times)[:10], number))
            sample = sorted(pairs)[-9:]
            if len(sample) != 9:
                continue
        except (OSError, ValueError, KeyError, TypeError):
            continue
        end = max((version for _, version in sample), key=lambda v: tuple(map(int, v.split("."))))
        title = f"{name} 到 {end}，从九个版本的发布时间安排依赖巡检"
        if title in titles:
            continue
        days = [date.fromisoformat(d) for d, _ in sample]
        gaps = [(b-a).days for a,b in zip(days, days[1:])]
        summary = f"相邻版本隔了 {min(gaps)} 至 {max(gaps)} 天。用 {name} 的公开元数据算一次中位数，再看自动升级流程该把哪些事件单独处理。"
        body = f"""## 如果每周只查一次更新

假设一个 AI 项目只在周五检查依赖。为了估计一次可能要处理多少更新，先从 [{name} 的发布记录](https://pypi.org/project/{name}/#history)取一段真实样本。采样日为 {day}，只选三个数字组成的版本号，每个版本取仍可用文件中最早的上传日期，统一按 UTC 统计。

## 不安装任何包也能复算

下面把最后九组日期和版本号固定下来。用 Python 3 运行，比较八次间隔。先不按版本号排序，维护分支也可能在新版之后发布补丁。

~~~python
from datetime import date
from statistics import median
rows = {json.dumps(sample)}
dates = [date.fromisoformat(d) for d, version in rows]
gaps = [(b-a).days for a,b in zip(dates, dates[1:])]
print(gaps, median(gaps))
print(sum(g < 7 for g in gaps))
~~~

间隔依次为 {gaps} 天，中位数为 {median(gaps):g} 天。其中 {sum(g < 7 for g in gaps)} 次不足一周。同日发布会记成零天，上传的具体时刻并未纳入计算。

## 把这个数字用在自己的项目里

取项目锁文件中的实际版本，把样本切到相同主版本，再按自然周分组。将一周内的候选更新放到同一个临时环境中，重放一组固定的模型响应和异常回执。若测试失败，再逐个版本缩小范围。发布间隔只反映更新密度，无法说明接口是否兼容，也不能据此自动接受升级。"""
        return dict(date=day, kind="original", title=title, summary=summary, body=body)
    return feed_experiment(day)
