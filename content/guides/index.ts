import { start } from "./start";

export const handbook = "6a72e054a728ecc47972148d";
const harness = "6a8657fbddb7423703b628b1";
type Guide = { title: string; summary: string; reviewed: string; version: string; checks?: string[] };

export const guides: Record<string, Guide> = {
  [handbook]: {
    title: "AI 实操手册",
    summary: "用一段会议记录学习写提示词、操作终端、调用本地模型。附完整脚本和验收样例。",
    reviewed: "2026-12-13",
    version: "Node.js 22+ · Ollama Generate API · 已验证文件读写和模拟接口",
  },
  "6a7ec274ddb7423703ae41fa": {
    title: "从零造一个 Coding Agent",
    summary: "用 TypeScript 实现一个能调用工具的助手。跟着一条消息走完八章，从数据结构写到完整循环。",
    reviewed: "2026-12-13",
    version: "TypeScript 教学版 · 旧版 zmzai-agent 源码快照",
    checks: [
      "把一次请求拆成文本、两次工具调用和两个返回值。交换返回顺序，确认仍能用调用 ID 一一配对。",
      "给读取工具传一个缺少路径的参数对象。预期在执行前返回字段错误，工具执行计数保持为零。",
      "在 JSON 字符串中间拆开两段数据。只收到第一段时不执行工具，收到完整参数并通过校验后只执行一次。",
      "用固定回复模拟连续三轮工具调用，把轮数上限设为二。检查是否留下清晰的停止原因。",
      "模拟用户拒绝写入。断言文件内容不变，模型能收到拒绝结果，下一轮不会默认取得授权。",
      "客户端收到第 3 条事件后断开，从该位置重新订阅。合并后检查序号连续，同一条结果只展示一次。",
      "给长对话加入一条必须遵守的约束。压缩后让模型复述约束，并检查未完成的工具调用仍有对应记录。",
      "用固定模型回复串起读取、提议修改、拒绝修改三步。把执行日志和目录差异一起作为验收结果。",
    ],
  },
  "6a850bd4ddb7423703b4eb78": {
    title: "Agent 健壮性进阶",
    summary: "从重复调用、超长日志到任务中断。八个故障场景，每章都有一个可观察的验收结果。",
    reviewed: "2026-12-13",
    version: "TypeScript 教学版 · 旧版 zmzai-agent 恢复机制",
    checks: [
      "把报错放在长日志末尾，开头放版本号。裁剪后应能同时找到它们，还要看得出中间省略了内容。",
      "将同一组参数的键顺序调换，比较两次签名。再改变一个真实参数，确认不会误判成重复操作。",
      "用假时钟在窗口内连续请求到达阈值。检查下一次调用被阻止，并验证冷却后可以恢复。",
      "两次读取同一缺失文件，随后创建它。检查守卫能否识别状态变化，允许新的有效尝试。",
      "给解析器一段缺少必填参数的 JSON。即使语法修复成功，仍应等待补齐参数，禁止猜测写入目标。",
      "压缩前后分别序列化原始事件列表，比较内容。视图可以缩短，原始记录应保持一致。",
      "让两个模拟任务各自申请一个独立临时目录。取消其中一个后，检查另一个的文件及任务状态。",
      "模拟写入成功但回执丢失。恢复时先核对文件，再决定是否继续。对照阅读 [WorkOS 如何续接任务](/blog/agent-resume)。",
    ],
  },
  [harness]: {
    title: "Harness 拆解课",
    summary: "六款编程工具与一个历史自研案例。用十章比较工具调度、权限决策和会话存储，最后迁移到自己的小项目。",
    reviewed: "2026-12-13",
    version: "2026 年 8 月源码快照 · 行号、配额与默认值仅供历史对照",
    checks: [
      "为六款工具各记一行版本、输入、可见结果。第七个对照是旧版 zmzai-agent，单独记录，避免混入外部工具统计。",
      "在空白练习项目中请求一次小改动，分别记下请求的动作、审批结果和最终差异。拒绝后应无变动。",
      "准备两条不同作用范围的项目说明，请工具复述生效规则，并记录哪些规则需要额外的自动检查。",
      "从同一轮对话分出两个方案，分别给出不同的文件名。检查两条分支能否独立回看。",
      "用固定的长文本比较两轮输入量。记录安装版本和实际读数，避免把历史额度当成当前承诺。",
      "从同一起点分别询问摘要和行动项。记录切换分支后还能看到哪些上文。",
      "固定输入前缀，只替换末尾的问题。分开记录首段等待时间和服务给出的缓存读数，延迟本身不能证明命中。",
      "只在临时练习目录用虚构文件做纸面推演。按工具、请求、是否询问、最终结果四列整理，区分真实观察与推断。",
      "把断点放在工具已完成和结果已入库之间，画出恢复时能读到的事件。标出哪些操作不可重复。",
      "原改造对象已经归档。用第一部的小项目替代，选择一个改动，先写失败用例，再比较改动前后的工具调用次数与最终文件。",
    ],
  },
};

export function describeGuide(id: string, course: { title: string; summary?: string }) {
  const guide = guides[id];
  return guide ? { title: guide.title, summary: guide.summary } : { title: course.title, summary: course.summary };
}

export function readChapter(id: string, chapter: { position: number; title: string; body: string }) {
  const { position, title, body } = chapter;
  if (id === handbook && start[position]) return start[position];
  const check = guides[id]?.checks?.[position];
  if (!check) return { title, body };
  const revise = (s: string) => id === harness ? s
    .replaceAll("七家全景", "六款工具与一个自研案例")
    .replaceAll("七家横评", "横评")
    .replaceAll("你自己的生产实现 zmzai-agent", "历史自研案例 zmzai-agent")
    .replaceAll("把九期的精华装回 zmzai-agent", "历史案例与迁移练习") : s;
  return { title: revise(title), body: "## 本章验收练习\n\n" + check + "\n\n---\n\n" + revise(body) };
}
