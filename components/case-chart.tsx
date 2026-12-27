import type { Locale, Subject } from "@/modules/blog/topics";
import styles from "./topics.module.css";

const charts = {
  retrieval: {
    en: { caption: "Same two rules in the prompt, same 15:30 arrival",
      rows: [["Foil first", "15:00 cutoff", "Too late"], ["General first", "16:00 cutoff", "Promises today"]] },
    zh: { caption: "同样在 15:30 交稿，同样能看到两条规则",
      rows: [["烫金优先", "15:00 截单", "已过时间"], ["通用优先", "16:00 截单", "承诺当天取"]] },
  },
  memory: {
    en: { caption: "A new chat asks for the next issue, A13",
      rows: [["A12 only", "No match", "Date shown"], ["Whole series", "A matches", "Date hidden"]] },
    zh: { caption: "新会话请求制作下一期 A13",
      rows: [["限定 A12", "期号不同", "显示日期"], ["整本 A 刊", "刊物匹配", "日期消失"]] },
  },
  grading: {
    en: { caption: "With 15 review slots and a limit of two misses, both options fail",
      rows: [["Cutoff 80", "12 reviews", "4 misses"], ["Cutoff 95", "35 reviews", "1 miss"]] },
    zh: { caption: "复核上限 15 条，最多漏 2 条，两种门槛都未达标",
      rows: [["门槛 80 分", "送审 12 条", "漏过 4 条"], ["门槛 95 分", "送审 35 条", "漏过 1 条"]] },
  },
  signals: {
    en: {
      caption: "How 15 verified failures become an estimate of 72",
      rows: [
        ["20 complaints", "12 of 20 failed", "12 confirmed"],
        ["980 quiet cases", "3 of 49 failed", "60 estimated"],
      ],
    },
    zh: {
      caption: "实查失败 15 单，怎么推到估计 72 单？",
      rows: [
        ["20 单有投诉", "查 20 单，错 12 单", "确认 12 单"],
        ["980 单无投诉", "查 49 单，错 3 单", "估计 60 单"],
      ],
    },
  },
  replay: {
    en: {
      caption: "Episode 5 already has an intro. Can the agent see the editor’s decision?",
      rows: [
        ["By wording", "Saved decision", "Keep · 1 intro"],
        ["By episode", "Studio rule", "Add · 2 intros"],
      ],
    },
    zh: {
      caption: "第五期已有片头，助手能查到编辑的决定吗？",
      rows: [
        ["按问法分", "命中编辑决定", "保留，共 1 段"],
        ["按节目分", "沿用录音间惯例", "再加，共 2 段"],
      ],
    },
  },
  rollout: {
    en: {
      caption: "The same timeout after shipment S1, two ways to retry",
      rows: [
        ["Reuse key", "S1 returned", "One parcel"],
        ["New key", "S2 created", "Two parcels"],
      ],
    },
    zh: {
      caption: "出库单 S1 已生成，响应超时后两种重试的区别",
      rows: [
        ["复用履约键", "返回原单 S1", "一个包裹"],
        ["换新履约键", "新建单据 S2", "两个包裹"],
      ],
    },
  },
};

export function CaseChart({ id, lang }: { id: Subject; lang: Locale }) {
  const chart = charts[id][lang];
  return <figure className={styles.chart} data-case={id}>
    <figcaption>{chart.caption}</figcaption>
    {chart.rows.map(([input, action, result]) => <div key={input}>
      <span>{input}</span><i aria-hidden="true">→</i><span>{action}</span><i aria-hidden="true">→</i><b>{result}</b>
    </div>)}
  </figure>;
}
