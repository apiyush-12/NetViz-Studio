import type { Metadata } from "next";
import { LearnView } from "@/components/learn/learn-view";
import { learningTopics, toTopicSummary } from "@/data/learning-content";

export const metadata: Metadata = {
  title: "Learn networking",
  description: "Concept guides covering routing, switching, addressing, transport, security, and cloud networking.",
};

export default function LearnPage() {
  return <LearnView topics={learningTopics.map(toTopicSummary)} />;
}
