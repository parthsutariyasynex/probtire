
import "intl-tel-input/build/css/intlTelInput.css";
import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import localFont from "next/font/local";
import { cookies, headers } from "next/headers";
import { CartProvider } from "../modules/cart/context/CartContext";
import { GiftProvider } from "../modules/cart/context/GiftContext";
import { ReduxProvider } from "@/store/provider";
import ProtectedLayout from "@/app/components/ProtectedLayout";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { NextAuthProvider } from "@/components/providers/NextAuthProvider";
import DirectionSync from "@/app/components/DirectionSync";
import {
  localeDirection,
  isValidLocale,
  defaultLocale,
  type Locale,
  LOCALE_COOKIE
} from "@/lib/i18n/config";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import TranslationWrapper from "@/components/providers/TranslationWrapper";
import SiteThemeSync from "@/components/SiteThemeSync";
import { getSiteMetadata } from "@/src/lib/metadata";

// Brand font (client request): Amoriah for Arabic. Only a Regular file exists, so it is declared for
// every weight (100-900): the browser then uses it as is instead of faking bold. Rubik stays loaded as a fallback
// for characters Amoriah does not have (e.g. the Saudi riyal sign, some symbols).
const amoriah = localFont({
  src: "./fonts/Amoriah-Regular.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-amoriah",
  // Amoriah's letters are drawn small next to Montserrat/Rubik: enlarge only its glyphs (Latin text is not affected)
  declarations: [{ prop: "size-adjust", value: "125%" }],
  // the auto-generated "Fallback" face covers every character and would block the next font in the stack
  adjustFontFallback: false,
});

// Client update: Montserrat for English (Latin text and digits). Montserrat has no Arabic glyphs, so Arabic text
// falls through to Amoriah automatically (stack: Montserrat -> Amoriah -> Rubik). Variable font = all weights.
const montserrat = localFont({
  src: "./fonts/Montserrat-Variable.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-montserrat",
  // the auto-generated "Fallback" face covers every character and would block the next font in the stack
  adjustFontFallback: false,
});

const rubik = Rubik({
  subsets: ["latin", "arabic"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-rubik",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: true,
});

// Site title/description of the selected website + language, from Magento storeConfig.
export async function generateMetadata(): Promise<Metadata> {
  const meta = await getSiteMetadata();
  // Same favicon as the live site (pro.btire.com/media/favicon/btire-favicon.png).
  return { ...meta, icons: { icon: [{ url: "/btire-favicon.png", type: "image/png" }], shortcut: "/favicon.ico", apple: "/btire-favicon.png" } };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Try x-locale header (set by middleware rewrite)
  const headerList = await headers();
  const headerLocale = headerList.get("x-locale");

  // 2. Fallback to cookie
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;

  const localeValue = (headerLocale && isValidLocale(headerLocale))
    ? headerLocale
    : (localeCookie && isValidLocale(localeCookie))
      ? localeCookie
      : defaultLocale;

  const locale = localeValue as Locale;
  const dir = localeDirection[locale];
  // Magento store view code from the URL's first segment (set by middleware).
  const headerStore = headerList.get("x-store");
  const store = headerStore && /^[a-z0-9_]+$/i.test(headerStore) ? headerStore : locale;

  return (
    <html lang={locale} dir={dir} data-site={headerList.get("x-site") === "altalayi" ? "altalayi" : undefined} suppressHydrationWarning>
      <head>
        {/* Before the first paint: tell the CSS whether the last loaded quote was empty, so the quote
            skeleton (items / empty) is the right one from the very first frame. */}
        <script dangerouslySetInnerHTML={{ __html: 'try{if(sessionStorage.getItem("quote:count")==="0")document.documentElement.setAttribute("data-quote-empty","1")}catch(e){}' }} />
      </head>
      <body className={`${montserrat.variable} ${amoriah.variable} ${rubik.variable} font-rubik`}>
        <LocaleProvider initialLocale={locale} initialStore={store}>
          <TranslationWrapper>
            <ReduxProvider>
              <NextAuthProvider>
                <CartProvider>
                  <GiftProvider>
                    <DirectionSync />
                    <SiteThemeSync />
                    <Toaster
                      position="top-right"
                      reverseOrder={false}
                      toastOptions={{
                        // Readable notifications: they used to inherit the page's tiny uppercase text.
                        style: {
                          fontSize: "15px",
                          fontWeight: 500,
                          lineHeight: 1.4,
                          textTransform: "none",
                          letterSpacing: "normal",
                          color: "#000",
                          padding: "12px 16px",
                          maxWidth: "420px",
                        },
                      }}
                    />
                    <ProtectedLayout>
                      {children}
                    </ProtectedLayout>
                  </GiftProvider>
                </CartProvider>
              </NextAuthProvider>
            </ReduxProvider>
          </TranslationWrapper>
        </LocaleProvider>
      </body>
    </html>
  );
}