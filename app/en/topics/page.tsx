import { TopicIndex } from "@/components/topic-pages";
import { indexMeta } from "@/modules/blog/topic-metadata";

export const metadata = indexMeta("en", "topics");

export default function Page() {
  return <TopicIndex lang="en" kind="topics" />;
}
