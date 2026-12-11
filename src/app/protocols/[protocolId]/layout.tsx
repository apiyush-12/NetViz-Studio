import type { Metadata } from "next";
import { getProtocol } from "@/features/protocols/registry";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ protocolId: string }>;
}): Promise<Metadata> {
  const { protocolId } = await params;
  const protocol = getProtocol(protocolId);
  if (!protocol) return { title: "Protocol not found" };
  return { title: `${protocol.name} visualizer`, description: protocol.summary };
}

export default function ProtocolLayout({ children }: { children: React.ReactNode }) {
  return children;
}
