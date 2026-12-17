import type { Metadata } from "next";
import { getStaticMetadata } from "@/src/lib/metadata";

// Magento's own address: /customerstock/stock/index/
export async function generateMetadata(): Promise<Metadata> {
  return getStaticMetadata("customer-stocks");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
