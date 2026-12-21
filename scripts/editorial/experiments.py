"""Only the reviewed examples below run on the server. Drafts are always data."""
import json
import re
import subprocess
from datetime import date, timedelta
from xml.etree import ElementTree

from audit import public
from cadence import report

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


FIELD_GUIDE = "一张值班表为何会写错人？沿着 Agent 的一次调用做六组回放"

OPENING = """负责人打开早报，看到甲组由小叶值班，乙组由小林值班。两个名字都认识，今天也确实都有排班。麻烦在于人恰好写反了。如果给这套助手出一道只检查“答案里有没有这两个人”的题，它还能拿满分。

下面把这张表当成虚构故障，拆出六个可以独立运行的实验。第一个实验足以解释错位。其余五个用来回答一个更难的问题，修完位置以后，遇到超时、截断或跨日重跑，这张表还值得相信吗？它们分别改变一个条件，不能把六次局部结果拼成一次真实的线上事故。

> 确定值班日期 → 发出两次查询 → 按请求编号收回结果
>
> 缺一项 → 明确标缺 → 只补查缺失项
>
> 收齐 → 核对时间与姓名 → 保存当时的版本

| 排查位置 | 只看最后一段文字会漏掉什么 | 应留的证据 |
| --- | --- | --- |
| 并行查询 | 两个人名齐全，所属组却颠倒 | 请求和回执的成对编号 |
| 失败重试 | 请求超时，旧值还留在页面上 | 尝试次数和每项状态 |
| 字节流 | 同一串字节换个切法就乱码 | 解码边界和结束状态 |
| 任务恢复 | 缺失字段和主动清空看起来一样 | 序列化前后的字段集合 |
| 跨日补跑 | 同一时刻落入两个不同日期 | 任务期号和数据生效时间 |

每一节都是独立程序。将代码分别保存为 `case.mjs`，用 Node.js 22 或更新版本执行 `node case.mjs`。下方输出由发布任务逐段运行并逐行核对。样例只使用内存数据，不访问排班系统，也不调用模型。"""


# Each note follows the corresponding executable case above.
NOTES = [
    """先把两次查询的开始顺序写到纸上，再把回执按返回顺序排一遍。假设甲组查询耗时较长，你会得到两张各自完全正确的清单。故障出现在把两张清单的第一行当作一对的那一刻。一个常见误解是只要应用使用并行查询，就一定有这个问题。实际要找的是谁把回执追加到了数组尾部，又是谁把这个数组当作请求顺序来读。

这里用组名作编号只是为了让错位一眼可见。真实的助手可能先查今天的甲组，再问昨天的甲组。两个请求共享组名，用组名建表会覆盖一次结果。给每次逻辑查询分配独立编号，另外保留日期和组名用于核对。遇到同一编号第二次返回，先比较版本与内容。内容一致可以标成重复回执，内容冲突就留给上层处理，别让最后到达的结果自动胜出。

一个便宜的回归用例是把两份回执的排列全部跑一遍，再各自复制一次、丢弃一次。前两次应得到相同的值班表。重复时不能多出一个当班人，缺失时不能把另一个人的名字挪过来补空。这个用例不需要模型，也不会随着接口负载变快变慢。""",
    """再把注意力转到一个看似和错位无关的地方。假设传输的是人名，界面显示了替换符，值班系统里却能查到正确姓名。先对比解码前的字节长度，再比对完整字节序列。如果字节相同，继续排查解码器生命周期。后端数据库和模型都还没有理由为这个现象负责。

把每条回复当作一条独立的流。解码器状态跟着那条流走，直到明确收到结束信号。试想甲组的最后一个汉字只收到了开头，乙组的首块数据恰好先到。两个请求共享一个解码器，就把两条互不相关的字节流拼在了一起。前一节为每条请求保留的编号在这里又派上了用场。

再做一个反向检查。关掉网络分块，把完整字节一次解码。如果这次仍然异常，就去对照写入前的原始值。分块实验只说明边界处理能制造乱码，不能证明眼前每一个替换符都来自同一原因。只有拿到完整性证据，才能决定是重新请求、重新解码，还是向上游报告原始值异常。""",
    """把重试次数设为零的意图，是保留第一次调用，失败后及时把缺失状态交给读者。对照程序里两个表达式，先算清一个数是“额外允许几次”，还是“总共允许几次”。如果消费端按总次数循环，零次可能直接跳过首次查询，修好配置读取也救不回来。

把默认值集中放在一处。入口拒绝负数、小数和文本，执行器只接收已经解析的非负整数。每次尝试都带上逻辑请求编号和递增的尝试序号。这样一条晚到的旧请求不会伪装成另一个组的新查询。

再检查一次等待预算。假设整张表必须在十秒内交付，单次请求最长四秒。三次额外尝试即便没有任何退避等待，最坏也要十六秒。与其到点再把未完成的工作全部丢弃，可以在每次重试前比较剩余时间和单次上限，把来不及完成的组明确列在待补清单里。这里的秒数用于演算预算，没有测过任何真实接口。""",
    """回到早报，凌晨补跑有两个很容易混淆的问题。今天是哪天？要补的这张表是哪天的？哪怕每台机器都改用同一个时区，第二个问题仍可能答错。把任务创建时决定的期号随任务一起持久化，恢复时读取这个值，不用恢复那一刻的日期重算。

给两次组别查询都带上同一个业务日期。如果甲组接口返回了昨天的缓存，乙组给出的是今天的排班，编号匹配仍然会成功。此时应把生效日期不一致单独列出来，不能只看两个请求都返回了成功状态。对于没有生效时间的接口，至少说明查询发生的时刻和无法确定的范围。

最后把补跑场景也固定在测试里。让任务在午夜之前创建，等到午夜之后才收到第二份回执。检查文件名、展示日期和查重记录是否仍指向同一期，再让新一天的任务正常执行。两期都能独立打开才算通过。""",
    """如果早报允许先发布部分信息，读者看到的就应是“甲组已核对，乙组待补”，不要把昨天的数据悄悄补到今天的空位上。把成功、失败、尚未返回和主动跳过分开记录。缺少一个分组时，先保留另一个分组的编号、结果和采集时间。

这里有个很适合拿来排除误判的对照。将样例里的失败改成延迟成功，再等全部结果。检查数组里每个位置关联的请求。使用按输入顺序返回结果的组合方法，和自己在各自的完成回调里向数组追加记录，行为可以完全不同。要复现开头的故障，就得把实际收集结果的那几行代码也带进测试。

还有一类请求永远不结束。等全部请求落定的写法不能替你决定截止时间。给每项设置明确的终止条件，并确认底层请求是否真的停下。超时后才抵达的回执只能更新它自己的任务记录，不能抢走新一期的位置。""",
    """假设甲组原来有负责人，今天明确排空。上游发来空值，恢复程序却把所有空值都解释成“保持原样”，昨天的人就又出现在今天的表里。反过来，如果把没有返回的字段也解释成清空，短暂的查询故障就能擦掉一条有效记录。

比起要求每个调用者猜测空值含义，更可靠的做法是把操作写进数据。更新时携带新值，明确清空时保存清空动作，未查询到时保留未知状态。检查恢复流程时先对照原始字段是否存在，再看字段的值。只把对象打印出来凭肉眼比较，容易把一开始就没发出来的字段忽略掉。

将这组往返实验接在前面的超时用例之后。让乙组超时，保存中间状态，重启后只补乙组。验收时看两件事，甲组已经确认的姓名有没有被覆盖，乙组真正返回空排班时能不能把状态从待补改为无人值班。""",
]

CLOSING = """## 把六次回放接成一条验收路径

单元实验都通过以后，仍然值得再做一次跨步骤回放。提前保存两份虚构排班，第二天交换两个人的组别。先让甲组成功，让乙组超时，在写完中间记录时停止程序。把时钟越过午夜，恢复任务，同时送入迟到的旧回执和新一期的正常回执。

第一次验收只看昨日那一期。两个姓名应当按昨日的编号和日期归位，补查次数符合配置，没有一条新回执被挪过来。第二次验收只看今天这一期。昨天的迟到结果即便晚于所有新结果到达，也不能改写已经展示的姓名。最后故意删掉乙组的一条回执再跑，确认读者能看见缺失提示。

上面是接入实际应用后应补的集成测试。这里实际运行的六段程序只隔离了其中的局部条件。这样分开记录有个好处，下一次线上有人说“早报又写错人了”，你能先问清楚错的是组别、日期、姓名本身，还是任务恢复后的状态，然后挑最小的一段开始复现。"""


def experiment(day, titles):
    if FIELD_GUIDE in titles:
        return package_experiment(day, titles)
    parts = [OPENING]
    for index, case in enumerate(CASES):
        detail = NOTES[index]
        title, _, intro, code, expected, note, ref, url = case
        output = subprocess.check_output(["node", "--input-type=module", "-e", code],
                                         text=True, timeout=8).strip()
        if output != expected:
            raise RuntimeError("unexpected experiment result")
        parts.extend(["## " + title, intro, "~~~js\n" + code + "\n~~~",
                      "~~~text\n" + output + "\n~~~", note, detail, f"参考 [{ref}]({url})。"])
    return dict(date=day, kind="original", title=FIELD_GUIDE,
                summary="从两份回执对错位置开始，分别复现并发收集、局部失败、重试、分块解码、字段丢失与跨日恢复中的问题。每次只改变一个条件。",
                body="\n\n".join(parts))


def feed_experiment(day):
    # 离线持续数周后，用当天实际数据重测，保留可复现输入。
    root = ElementTree.fromstring(public("/feed.xml"))
    first = date.fromisoformat(day) - timedelta(days=14)
    links = [i.findtext("link").split("/")[-1] for i in root.findall(".//item")
             if "/blog/ai-daily-" in i.findtext("link", "")]
    sample = sorted(s[-10:] for s in links if re.fullmatch(r"ai-daily-\d{4}-\d\d-\d\d", s)
                    and first.isoformat() <= s[-10:] < day)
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
    rows = [(stamp, "ai-daily-" + stamp) for stamp in sample]
    return dict(date=day, kind="original", title=title, summary=summary,
                body=body + "\n\n" + report(rows))


def package_experiment(day, titles):
    """Compare fresh public release metadata without downloading or running packages."""
    from audit import read
    from statistics import median

    packages = ["openai", "anthropic", "langgraph", "transformers", "pydantic-ai",
                "google-genai", "llama-index-core", "openai-agents", "mcp", "tiktoken",
                "litellm", "sentence-transformers", "datasets", "tokenizers", "gradio", "vllm"]
    offset = sum("个版本的发布时间" in title for title in titles) % len(packages)
    for name in (packages[offset:] + packages[:offset])[:4]:
        try:
            versions = json.loads(read("https://pypi.org/pypi/" + name + "/json"))["releases"]
            pairs = []
            for number, files in versions.items():
                if re.fullmatch(r"[0-9]{1,10}\.[0-9]{1,10}\.[0-9]{1,10}", number):
                    times = [f["upload_time_iso_8601"] for f in files if not f["yanked"]]
                    if times:
                        pairs.append((date.fromisoformat(min(times)[:10]).isoformat(), number))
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
        summary = f"相邻版本隔了 {min(gaps)} 至 {max(gaps)} 天。用 {name} 的公开元数据算一次中位数，再为 Agent 依赖更新设计回放和上线观察。"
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
        body += """

## 把依赖巡检接回 Agent 外循环

依赖更新是外循环的一个输入，不是直接发布的证据。先记录当前模型、提示词、工具和依赖的版本，用相同的用户请求和模拟回执分别运行基线与候选。查看工具参数、异常处理和最终业务状态，保留候选解决的问题，也记录新出现的退化。遇到不兼容时缩小到具体版本和调用条件，再决定修改代码、固定版本或暂缓更新。

这些回放是对读者的操作建议，不是本文已经执行的兼容性实验。上线后还要观察真实流量中的工具错误、业务结果和数据缺失。出现无法确认的状态时保留证据并暂停扩大范围，不把一次成功安装当作用户任务完成的证明。"""
        return dict(date=day, kind="original", title=title, summary=summary,
                    body=body + "\n\n" + report(sample))
    return feed_experiment(day)
