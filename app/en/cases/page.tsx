import { TopicIndex } from "@/components/topic-pages";
import { indexMeta } from "@/modules/blog/topic-metadata";

export const metadata = indexMeta("en", "cases");

export default function Page() {
  return <TopicIndex lang="en" kind="cases" />;
}
