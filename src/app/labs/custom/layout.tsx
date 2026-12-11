import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Custom lab builder",
  description: "Design your own networking lab with custom objectives.",
};

export default function CustomLabLayout({ children }: { children: React.ReactNode }) {
  return children;
}
