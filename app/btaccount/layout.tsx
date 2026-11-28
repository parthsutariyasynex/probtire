import type { Metadata } from "next";
import { getStaticMetadata } from "@/src/lib/metadata";

// Same page title as the login page (this screen is part of the login flow).
export async function generateMetadata(): Promise<Metadata> {
  return getStaticMetadata("login");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
