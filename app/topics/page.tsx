import { TopicIndex } from "@/components/topic-pages";
import { indexMeta } from "@/modules/blog/topic-metadata";

export const metadata = indexMeta("zh", "topics");

export default function Page() {
  return <TopicIndex lang="zh" kind="topics" />;
}
