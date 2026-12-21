// Slides of the login page's left panel, from Magento CMS blocks (public — no login needed):
//   home_page_btaccount_<lang>_1, _2, _3 …   (lang = en | ar)
// Each block holds a small HTML snippet:
//   <div class="bt-slide-bg" style="background-image: url('…')">
//     <p class="bt-kicker">…</p>  <h2>…</h2>  <p>…</p> (one or more)  <p class="bt-tagline">…</p>
//   </div>
// We read it into plain fields (image, eyebrow, title, paragraphs, tagline) and send only TEXT to the browser —
// the HTML is never rendered as-is.
import { NextRequest, NextResponse } from "next/server";

export const revalidate = 300;

const MAGENTO_GRAPHQL = (process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "").replace(/\/+$/, "") + "/graphql";
const MAX_SLIDES = 6;

const QUERY = `query LoginSlides($ids: [String]) { cmsBlocks(identifiers: $ids) { items { identifier title content } } }`;

type Slide = {
    image: string | null;
    eyebrow?: string;
    title: string;
    paragraphs: string[];
    tagline?: string;
};

function decodeEntities(s: string): string {
    return s
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;|&apos;/g, "'")
        .replace(/&nbsp;/g, " ")
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&amp;/g, "&");
}

function text(html: string): string {
    return decodeEntities(html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

// Magento's Page Builder wraps the snippet in a <div data-content-type="html"> and escapes it (&lt;div …&gt;);
// a block saved without Page Builder is already plain HTML. Decode only while tags are still escaped.
function unwrap(raw: string): string {
    let h = raw;
    for (let i = 0; i < 2 && /&lt;\s*(div|p|h2)\b/i.test(h); i++) h = decodeEntities(h);
    return h;
}

function parseSlide(raw: string): Slide | null {
    const h = unwrap(raw);
    const bg = /background-image\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i.exec(h)?.[1]?.trim() || null;
    // Only http(s) or site-relative images are accepted.
    const image = bg && /^(https?:\/\/|\/(?!\/))/i.test(bg) ? bg : null;
    const eyebrow = /<p[^>]*class="[^"]*bt-kicker[^"]*"[^>]*>([\s\S]*?)<\/p>/i.exec(h)?.[1];
    const title = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(h)?.[1];
    const tagline = /<p[^>]*class="[^"]*bt-tagline[^"]*"[^>]*>([\s\S]*?)<\/p>/i.exec(h)?.[1];
    const paragraphs: string[] = [];
    for (const m of h.matchAll(/<p([^>]*)>([\s\S]*?)<\/p>/gi)) {
        if (/bt-kicker|bt-tagline/i.test(m[1])) continue;
        const t = text(m[2]);
        if (t) paragraphs.push(t);
    }
    const t = title ? text(title) : "";
    if (!t && !image) return null;
    return { image, eyebrow: eyebrow ? text(eyebrow) || undefined : undefined, title: t, paragraphs, tagline: tagline ? text(tagline) || undefined : undefined };
}

export async function GET(req: NextRequest) {
    const lang = req.nextUrl.searchParams.get("lang") === "ar" ? "ar" : "en";
    const ids = Array.from({ length: MAX_SLIDES }, (_, i) => `home_page_btaccount_${lang}_${i + 1}`);
    try {
        const res = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers: { "Content-Type": "application/json", Store: lang },
            body: JSON.stringify({ query: QUERY, variables: { ids } }),
            next: { revalidate: 300 },
        });
        const json = await res.json();
        // A block that does not exist comes back as a null item (plus an error) — just skip it.
        const items: Array<{ identifier: string; content: string } | null> = json?.data?.cmsBlocks?.items ?? [];
        const slides = items
            .filter((i): i is { identifier: string; content: string } => !!i?.content)
            .sort((a, b) => a.identifier.localeCompare(b.identifier, undefined, { numeric: true }))
            .map((i) => parseSlide(i.content))
            .filter((s): s is Slide => !!s);
        return NextResponse.json({ slides }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
    } catch {
        // The page then keeps its built-in slides.
        return NextResponse.json({ slides: [] });
    }
}
