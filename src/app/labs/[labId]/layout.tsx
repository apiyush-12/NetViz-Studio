import type { Metadata } from "next";
import { labRegistry } from "@/features/labs/lab-registry";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ labId: string }>;
}): Promise<Metadata> {
  const { labId } = await params;
  const lab = labRegistry.getLab(labId);
  if (!lab) return { title: "Lab not found" };
  return { title: lab.title, description: lab.description };
}

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return children;
}
