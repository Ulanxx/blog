import { TopicDetail } from "@/components/topic-pages";
import { detailMeta } from "@/modules/blog/topic-metadata";

type Props = { params: Promise<{ slug: string }> };

export function generateMetadata({ params }: Props) {
  return detailMeta("en", "cases", params);
}

export default function Page({ params }: Props) {
  return <TopicDetail lang="en" kind="cases" params={params} />;
}
