import type { Metadata } from "next";
import { getStaticMetadata } from "@/src/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return getStaticMetadata("target");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
