"use client";

import { useState } from "react";
import { coverDecisions, printDecision, reviewQueue, scopes, type Scope } from "@/modules/blog/diagnosis";
import styles from "./topics.module.css";

export function RetrievalLab({ en }: { en: boolean }) {
  const [context, setContext] = useState(false);
  const [priority, setPriority] = useState(false);
  const [minutes, setMinutes] = useState(930);
  const result = printDecision(context, priority, minutes);
  const time = Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");
  return <section className={styles.lab} id="lab">
    <div>
      <h2>{en ? "Can the foil job go out today?" : "这单烫金今天能取吗？"}</h2>
      <p>{en ? "The shop accepts foil jobs before 15:00 and standard jobs before 16:00. Search found both rules. The simulated agent defaults to the standard rule." : "烫金须在 15:00 前交稿，普通件须在 16:00 前。检索命中两条规则，模拟助手默认采用普通件条款。"}</p>
      <label><input type="checkbox" checked={context} onChange={e => setContext(e.target.checked)} />{en ? "Include the foil rule in the prompt" : "把烫金条款送进上下文"}</label>
      <label><input type="checkbox" checked={priority} onChange={e => setPriority(e.target.checked)} />{en ? "Prefer the matching process rule" : "优先采用对应工艺的条款"}</label>
      <label htmlFor="arrival">{en ? "File received" : "交稿时间"} <strong>{time}</strong></label>
      <input type="range" id="arrival" min="870" max="990" value={minutes} onChange={e => setMinutes(e.target.valueAsNumber)} />
    </div>
    <div aria-live="polite">
      {en ? "Cutoff used" : "采用的截单时间"} · {result.cutoff}:00
      <output>{result.sameDay ? en ? "Ready today" : "当天可取" : en ? "Cutoff missed" : "已过截单时间"}</output>
      <p>{!result.correct ? en ? "Wrong promise. The foil window has closed." : "承诺有误，烫金已经截单。"
        : result.cutoff === 16 ? en ? "Right answer, wrong rule. Try 15:30." : "碰巧答对，依据仍错。试试 15:30。"
        : en ? "The decision and the rule both match." : "判断和依据都正确。"}</p>
      <p>{!context ? en ? "The foil rule never reached the agent." : "烫金条款在组装上下文时丢失。"
        : !priority ? en ? "Both rules are visible. The general rule still wins." : "两条都看到了，仍优先用了通用规则。"
        : en ? "Check 14:59 and 15:00 to test the exact boundary." : "分别试试 14:59 和 15:00，检查截单边界。"}</p>
    </div>
  </section>;
}

export function MemoryLab({ en }: { en: boolean }) {
  const [scope, setScope] = useState<Scope>("account");
  const [revoked, setRevoked] = useState(false);
  const results = coverDecisions(scope, revoked);
  const names = en ? ["This chat", "This issue", "This series", "All series"] : ["只在本次对话", "只在本期", "整本刊物", "全部刊物"];
  const runs = en ? ["A12 · original", "A12 · reprint", "A13 · next issue", "B12 · other series"] : ["A12 初稿", "A12 跨会话重印", "A13 下一期", "B12 另一本刊物"];
  return <section className={styles.lab} id="lab">
    <div>
      <h2>{en ? "What should the agent remember?" : "这句话该记到哪里？"}</h2>
      <p>{en ? "Covers normally show the date. Hide it for issue A12 only, including reprints in a new chat. All runs use the same account." : "封面默认显示日期。仅 A 刊第 12 期隐藏日期，换会话重印也要沿用。四次测试使用同一账号。"}</p>
      <fieldset className={styles.scopes}>
        <legend>{en ? "Save the exception for" : "例外适用范围"}</legend>
        {scopes.map((id, i) => <label key={id}><input type="radio" name="scope" checked={scope === id} onChange={() => setScope(id)} />{names[i]}</label>)}
      </fieldset>
      <label><input type="checkbox" checked={revoked} onChange={e => setRevoked(e.target.checked)}/>{en ? "Withdraw the exception and rerun" : "撤销例外，再跑四项"}</label>
    </div>
    <div aria-live="polite">
      {en ? "Correct covers" : "符合要求的封面"}
      <output>{results.filter(r => r.correct).length} / 4</output>
      {results.map((r, i) => <p key={runs[i]}>{runs[i]} · {r.hide ? en ? "Hidden" : "隐藏日期" : en ? "Dated" : "显示日期"} {r.correct ? "✓" : "✗"}</p>)}
      {revoked && <p>{en ? "All covers now use the default. Restore the exception to compare scopes." : "撤销后都应恢复默认值。重新启用例外，才能区别范围是否正确。"}</p>}
    </div>
  </section>;
}

export function GradingLab({ en }: { en: boolean }) {
  const [cutoff, setCutoff] = useState(80);
  const [capacity, setCapacity] = useState(15);
  const { auto, missed, review, overflow, fits } = reviewQueue(cutoff, capacity);
  return <section id="lab" className={styles.lab}>
    <div>
      <h2>{en ? "Set the review budget" : "编辑一天能复核多少条？"}</h2>
      <p>{en ? "100 fictional citations, 10 unsupported. Scores at or above the threshold pass automatically. Allow at most two unsupported claims through." : "100 条模拟引文里有 10 条缺乏原文支持。分数达到门槛就自动通过，允许漏过的错引最多 2 条。"}</p>
      <label htmlFor="cutoff">{en ? "Auto-pass threshold" : "自动通过门槛"} <strong>{cutoff}</strong></label>
      <input type="range" id="cutoff" min="60" max="100" step="5" value={cutoff} onChange={e => setCutoff(e.target.valueAsNumber)} />
      <label htmlFor="capacity">{en ? "Review capacity" : "人工复核上限"} <strong>{capacity}</strong></label>
      <input type="range" id="capacity" min="0" max="100" step="5" value={capacity} onChange={e => setCapacity(e.target.valueAsNumber)} />
    </div>
    <div aria-live="polite">
      {en ? "Unsupported claims auto-passed" : "自动漏过的错引"}
      <output>{missed} / 10</output>
      <div className={styles.meter} aria-hidden="true">
        <span style={{ width: auto - missed + "%" }} /><span style={{ width: missed + "%" }} />
      </div>
      <ul className={styles.legend}>
        <li>{en ? "Supported, passed" : "正确放行"} <b>{auto - missed}</b></li>
        <li>{en ? "Unsupported, passed" : "错误放行"} <b>{missed}</b></li>
        <li>{en ? "Sent for review" : "送交复核"} <b>{review}</b></li>
      </ul>
      <p>{en ? `Auto-passed ${auto} · Over capacity ${overflow}` : `自动通过 ${auto} 条 · 超出容量 ${overflow} 条`}</p>
      <p>{fits ? en ? "Both limits hold on this batch. Test the rule on fresh claims." : "这批同时达标，下一步用新样本复验。"
        : en ? "Hold this batch." : "这批先不放行。"} {missed > 2 && (en ? "Too many misses." : "漏过的错引太多。")} {overflow > 0 && (en ? "The queue exceeds capacity." : "复核量超出上限。")}</p>
    </div>
  </section>;
}
