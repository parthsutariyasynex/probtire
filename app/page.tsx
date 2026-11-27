import { redirect } from "next/navigation";
import { headers, cookies } from "next/headers";

export default async function Home() {
  const headerList = await headers();
  const cookieList = await cookies();

  // Store code of the URL (set by middleware), else the language (header / cookie).
  const store = headerList.get("x-store") || headerList.get("x-locale") || cookieList.get("NEXT_LOCALE")?.value || "en";

  // Redirect to products. Middleware will handle auth check for /products.
  redirect(`/${store}/products`);
}