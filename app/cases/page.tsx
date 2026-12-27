import { TopicIndex } from "@/components/topic-pages";
import { indexMeta } from "@/modules/blog/topic-metadata";

export const metadata = indexMeta("zh", "cases");

export default function Page() {
  return <TopicIndex lang="zh" kind="cases" />;
}
