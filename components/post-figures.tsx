import Image from "next/image";
import type { Components } from "react-markdown";
import { parseLatency } from "@/modules/blog/latency";
import { LatencyChart } from "./latency-chart";
import styles from "./post-figures.module.css";

// Only interpret exact, bundled figures or plain numeric data in fenced blocks.
// Unknown languages and malformed samples remain readable code.
export const PostFigure: Components["pre"] = ({ node, children, ...props }) => {
  const code = node?.children[0];
  if (code?.type === "element" && code.tagName === "code" && code.children[0]?.type === "text") {
    const language = code.properties.className;
    const raw = code.children[0].value.trim();
    if (Array.isArray(language) && language.includes("language-figure") && raw === "skydive") {
      return (
        <figure className={styles.diagram}>
          <a href="/figures/skydive.svg" target="_blank" rel="noopener noreferrer">
            <Image src="/figures/skydive.svg" width={1100} height={365} unoptimized
              alt="先圈出日历，改口后更新场次，经人工确认并复核目标再点击。文字重复或位置偏移超限时取消点击。" />
            <span>语音调度与桌面文字定位 · 查看大图 ↗</span>
          </a>
          <figcaption>改口时先换掉候选场次。确认后再核对文字和位置，目标不符就取消点击。</figcaption>
        </figure>
      );
    }
    if (Array.isArray(language) && language.includes("language-latency")) {
      const samples = parseLatency(raw);
      if (samples) return <LatencyChart samples={samples} />;
    }
  }
  return <pre {...props}>{children}</pre>;
};
