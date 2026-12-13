import Link from "next/link";
import { library } from "@/app/lib/library";
import { Icon } from "./icon";

export async function Guides({ preview = false }: { preview?: boolean }) {
  const entries = await library().catch(() => null);
  if (!entries?.length) return <p className="blank">{entries ? "暂无已发布的文档" : "文档暂时无法加载，请稍后重试。"}</p>;
  return (
    <div className="guide-list">
      {entries.map((series, index) => (
        <section className="guide-group" key={series.id}>
          <div>
            <span className="kicker">SERIES / {String(index + 1).padStart(2, "0")}</span>
            <h2>{series.title}</h2>
            {!preview && <p>{series.description}</p>}
          </div>
          <div>
            {series.courses.slice(0, preview ? 3 : undefined).map((c) => (
              <Link key={c.href} className="guide" href={c.href}>
                <span><Icon name={c.video ? "play" : "book"} size={21}/></span>
                <div><h3>{c.title}</h3>{!preview && <p>{c.summary}</p>}</div>
                <Icon name="arrow"/>
              </Link>
            ))}
          </div>
        </section>
      )).slice(0, preview ? 1 : undefined)}
    </div>
  );
}
