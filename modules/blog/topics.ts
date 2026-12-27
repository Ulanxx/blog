export const subjects = ["signals", "replay", "rollout", "retrieval", "memory", "grading"] as const;
export type Subject = typeof subjects[number];
export type Locale = "zh" | "en";

export function localized(path: string, lang: Locale) {
  return lang === "en" ? "/en" + (path === "/" ? "" : path) : path;
}

export function alternatePath(path: string) {
  if (path === "/en") return "/";
  if (path.startsWith("/en/")) return path.slice(3);
  if (/^\/(topics|cases)(\/|$)/.test(path)) return localized(path, "en");
  return "/en";
}

export const pairedPaths = ["/", "/topics", "/cases",
  ...subjects.flatMap(id => ["/topics/" + id, "/cases/" + id])];

export function topicItems(lang: Locale) {
  return subjects.map((id, index) => ({
    id, date: "2026-12-27", number: "0" + (index + 1),
    href: localized("/topics/" + id, lang),
    article: localized("/cases/" + id, lang),
    ...copy[lang][id],
  }));
}

export function searchTopics(lang: Locale) {
  return topicItems(lang).flatMap(t => [
    { href: t.href, title: t.name, text: t.intro + " " + t.title, kind: lang === "en" ? "Topic" : "专题" },
    { href: t.article, title: t.title, text: t.summary + " " + t.name, kind: lang === "en" ? "Case study" : "案例" },
  ]);
}

export const related = {
  retrieval: ["outer-loop-retrieval-diagnosis", "outer-loop-evidence", "replay-05-counterfactual"],
  memory: ["agent-loop-03-reflection", "agent-loop-04-knowledge-skills", "outer-loop-replay-isolation"],
  grading: ["agent-loop-02-evaluation", "replay-04-grading", "outer-loop-release-gate"],
  signals: ["agent-loop-01-observation", "agent-loop-02-evaluation", "outer-loop-prioritization"],
  replay: ["replay-01-case", "replay-02-tools", "replay-03-split", "outer-loop-replay-isolation"],
  rollout: ["agent-loop-05-offline-evaluation", "outer-loop-release-gate", "agent-loop-06-release-observation"],
};

const copy = {
  en: {
    retrieval: {
      name: "Retrieval failures",
      intro: "Give the assistant the right print deadline. See what else has to change before it stops promising same-day pickup.",
      title: "The print shop rule that vanished between search and reply",
      summary: "A foil job arrives at 3:30 p.m. Search found the 3 p.m. cutoff. Four controlled runs trace how a 4 p.m. deadline made it into the reply.",
    },
    memory: {
      name: "Memory boundaries",
      intro: "Remove the date from one cover. Test what the assistant remembers on a reprint, the next issue and a different series.",
      title: "When “just this issue” became a permanent preference",
      summary: "A designer asks for a single exception. Follow it from the chat into saved memory, then test whether a correction survives a clean restart.",
    },
    grading: {
      name: "Grader calibration",
      intro: "Move the threshold on 100 citations and see how many unsupported claims get through to readers.",
      title: "A citation checker that agrees 90% of the time and catches nothing",
      summary: "An editor can review 15 claims per batch. Find out which score threshold, if any, also lets through at most two unsupported claims.",
    },
    signals: {
      name: "Silent failures",
      intro: "Find missed bookings in the quiet majority. Change the sample and watch the estimate move.",
      title: "The bookings nobody complained about",
      summary: "A booking assistant gets 20 complaints in 1,000 requests. Auditing just 49 quiet cases changes the picture.",
    },
    replay: {
      name: "Replay & evaluation",
      intro: "Run the same 36 podcast requests four ways. See how a familiar episode gives away the answer.",
      title: "Why a perfect replay failed 12 of 36 requests",
      summary: "An editor hears two intros on one show. The test suite passes every request. Follow the episode ID through the lookup table to see why.",
    },
    rollout: {
      name: "Safe rollouts",
      intro: "Compare two agents on matched tasks. Decide when a single regression should stop a release.",
      title: "Six fixes, one duplicate shipment",
      summary: "The candidate scores higher, yet the warehouse could ship twice. Build a release rule that catches the extra write and a rollback that accounts for it.",
    },
  },
  zh: {
    retrieval: {
      name: "检索与证据",
      intro: "把烫金截单时间放回上下文，看看助手为什么还在承诺当天取货。",
      title: "印厂三点截单，助手查到了，为什么还说四点？",
      summary: "一张下午三点半的烫金订单，检索结果里明明有正确条款。做四次对照，追查答案在哪一步被换成了普通印件的规则。",
    },
    memory: {
      name: "记忆的边界",
      intro: "只给这一期封面去掉日期，再试一次重印、下一期和另一本刊物。",
      title: "一句“这期先不放日期”，怎么成了长期偏好？",
      summary: "设计师只改了一期封面。沿着对话、记忆写入和读取记录，查清下期为什么也没了日期，再验证一次纠正能否跨会话生效。",
    },
    grading: {
      name: "自动评分校准",
      intro: "给 100 条引文调整放行门槛，看看有多少错误会漏到读者面前。",
      title: "引文审核一致率 90%，为什么一条错引也没拦住？",
      summary: "编辑每批最多复核 15 条，允许自动漏过的错引最多 2 条。用一张分数表算清楚，调阈值能不能同时满足这两个条件。",
    },
    signals: {
      name: "发现隐性失败",
      intro: "从没有投诉的预约中抽样，看看漏掉了多少次改期失败。",
      title: "没投诉的 980 次预约里，藏着多少失败？",
      summary: "一千次请求只收到二十次投诉。抽查其中四十九次没有投诉的预约，再看这份周报。",
    },
    replay: {
      name: "回放与评测",
      intro: "同样的 36 条播客导出请求，切换四种分组和索引条件，追查满分从何而来。",
      title: "播客导出拿了满分，换种分组怎么就错了十二条？",
      summary: "编辑听到两段片头，测试却全部通过。沿着节目编号追进查询表，找出验收答案泄漏的那一步。",
    },
    rollout: {
      name: "灰度与回滚",
      intro: "逐单对比新旧版本，看看什么时候一条回归就该拦下整次发布。",
      title: "修好六单，多发一件货，这一版能上线吗？",
      summary: "新版总分提高了，仓库却可能发两次货。用写入记录定发布条件，再处理回滚也撤不掉的那张单。",
    },
  },
};

// Fictional, stratified audit. Keep observed failures separate from estimates.
export function audit(misses: number) {
  const projected = misses * (980 / 49);
  return { projected, total: 12 + projected, observed: 12 + misses };
}

// Of 100 matched orders, 80 stay correct, 12 stay wrong, six improve and two regress.
export function gate(duplicate: boolean, missing: boolean) {
  return { before: 82, after: 86, decision: duplicate ? "stop" : missing ? "hold" : "pilot" } as const;
}
