import type { Metadata } from "next";
import { getStaticMetadata } from "@/src/lib/metadata";

// Magento's own addresses: /salesvisit/visit/index/ and /salesvisit/visit/view/id/<id>/
export async function generateMetadata(): Promise<Metadata> {
  return getStaticMetadata("sales-visit");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
