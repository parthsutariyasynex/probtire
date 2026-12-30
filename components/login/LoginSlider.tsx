"use client";

// Login page, left side: image slider with text on top of each image.
// The slides come from Magento (CMS blocks home_page_btaccount_<lang>_N, read by /api/login-slides) and are
// passed in through the `slides` prop. DEFAULT_SLIDES below are only the fallback when Magento sends none.

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface LoginSlide {
    /** Image URL. Without one a soft gradient background (`tone`) is used. */
    image?: string | null;
    /** Phone-size version of the image (below 768px). */
    imageMobile?: string | null;
    alt?: string;
    /** Which part of the image stays visible when it is cropped to the panel (CSS object-position). */
    imagePosition?: string;
    /** Placeholder background while there is no image. */
    tone?: "sky" | "warm" | "slate";
    eyebrow?: string;
    title: string;
    paragraphs?: string[];
    tagline?: string;
}

// Placeholder content (taken from the client's reference design) until Magento sends the real slides.
export const DEFAULT_SLIDES: LoginSlide[] = [
    {
        image: "/images/login/slide-1.jpg", // placeholder photo until Magento sends the real ones
        imagePosition: "58% 50%",
        eyebrow: "Welcome to BTIRE",
        title: "Driving Saudi Arabia's Tire Business Through One Digital Platform, One Network, Infinite Possibilities.",
        paragraphs: [
            "The official B2B platform of Bugshan Group, bringing together six specialized companies and 12+ world-leading tire brands under one connected ecosystem.",
            "From real-time inventory visibility and competitive pricing to quotation management, order processing, and delivery tracking, B-TIRE empowers businesses across the Kingdom with a faster, smarter, and more transparent procurement experience.",
        ],
        tagline: "One Platform. One Network. Infinite Possibilities.",
    },
    {
        image: "/images/login/slide-2.jpg", // placeholder photo until Magento sends the real ones
        imagePosition: "30% 50%",
        eyebrow: "Real-time visibility",
        title: "Live stock and competitive pricing across every brand you trade.",
        paragraphs: ["Check availability, compare prices and build your order from a single, always up-to-date catalogue."],
        tagline: "Faster. Smarter. More transparent.",
    },
    {
        tone: "slate",
        eyebrow: "From quotation to delivery",
        title: "Quotations, orders and delivery tracking in one place.",
        paragraphs: ["Request a quote, get it approved, place the order and follow it all the way to your door."],
        tagline: "One Network. Infinite Possibilities.",
    },
];

const TONES: Record<NonNullable<LoginSlide["tone"]>, string> = {
    sky: "bg-gradient-to-b from-[#cfe3f7] via-[#e8f1fa] to-[#f7fafd]",
    warm: "bg-gradient-to-b from-[#fde9b8] via-[#fdf3d6] to-[#fffaf0]",
    slate: "bg-gradient-to-b from-[#d5dbe4] via-[#e6eaf0] to-[#f5f7fa]",
};

const INTERVAL_MS = 6000;

// A slide that is only a picture (the text is printed in the image itself): no fade and no text on top.
const isPicture = (s: LoginSlide) => !!s.image && !s.title && !s.eyebrow && !(s.paragraphs || []).length && !s.tagline;

export default function LoginSlider({ slides = DEFAULT_SLIDES, loading = false }: { slides?: LoginSlide[]; loading?: boolean }) {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const count = slides.length;

    const go = useCallback((n: number) => setIndex(((n % count) + count) % count), [count]);

    useEffect(() => {
        if (paused || count < 2) return;
        const id = setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
        return () => clearInterval(id);
    }, [paused, count]);

    // A different set of slides (e.g. after a language switch) starts again from the first one.
    useEffect(() => { setIndex(0); }, [slides]);

    if (loading) {
        return (
            <section aria-busy="true" className="relative h-full min-h-[560px] overflow-hidden bg-[#eef3fa]">
                <div className="px-8 xl:px-14 pt-10 xl:pt-12 max-w-[760px] animate-pulse">
                    <div className="h-5 w-44 rounded bg-gray-200" />
                    <div className="mt-4 h-9 w-[92%] rounded bg-gray-200" />
                    <div className="mt-3 h-9 w-[80%] rounded bg-gray-200" />
                    <div className="mt-3 h-9 w-[55%] rounded bg-gray-200" />
                    <div className="mt-8 h-4 w-[90%] rounded bg-gray-200" />
                    <div className="mt-2 h-4 w-[75%] rounded bg-gray-200" />
                </div>
            </section>
        );
    }

    if (count === 0) return null;
    const allPictures = slides.every(isPicture);

    return (
        <section
            aria-roledescription="carousel"
            className={`relative h-full ${allPictures ? "min-[1200px]:min-h-[560px]" : "min-h-[420px] min-[1200px]:min-h-[560px]"} overflow-hidden grid`}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            {slides.map((s, i) => (
                <div
                    key={i}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${i + 1} / ${count}`}
                    aria-hidden={i !== index}
                    className={`relative col-start-1 row-start-1 transition-opacity duration-700 ${i === index ? "opacity-100" : "opacity-0 pointer-events-none"} ${isPicture(s) ? "bg-gradient-to-b from-[#b4d3f1] via-[#e4eefa] to-[#d8dce2]" : s.image ? "" : TONES[s.tone || "sky"]}`}
                >
                    {s.image && isPicture(s) && (
                        // Picture slide: phone image below 768px, desktop image above. On a phone / tablet the image keeps its own
                        // height; beside the login card the whole image is shown (never cropped, so the printed text stays readable).
                        // When the panel is taller than the image, the rows above and below are the image's own top / bottom edge
                        // stretched, so the picture runs on seamlessly and no gap shows.
                        <div className="min-[1200px]:absolute min-[1200px]:inset-0 min-[1200px]:flex min-[1200px]:flex-col">
                            <div aria-hidden="true" className="hidden min-[1200px]:block flex-1 bg-no-repeat" style={{ backgroundImage: `url("${s.image}")`, backgroundSize: "100% 6000%", backgroundPosition: "top" }} />
                            <picture>
                                {s.imageMobile && <source media="(max-width: 767px)" srcSet={s.imageMobile} />}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={s.image} alt={s.alt || ""} className="block w-full h-auto" />
                            </picture>
                            <div aria-hidden="true" className="hidden min-[1200px]:block flex-1 bg-no-repeat" style={{ backgroundImage: `url("${s.image}")`, backgroundSize: "100% 6000%", backgroundPosition: "bottom" }} />
                        </div>
                    )}
                    {s.image && !isPicture(s) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.image} alt="" style={{ objectPosition: s.imagePosition || "center" }} className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    {/* Light fade over the upper part so the dark text stays readable on any image */}
                    {!isPicture(s) && <div className="absolute inset-0 bg-gradient-to-b from-white/90 via-white/65 via-65% to-transparent max-lg:via-white/80 max-lg:via-80% max-lg:to-white/55" aria-hidden="true" />}

                    {!isPicture(s) && <div className="relative z-10 px-5 sm:px-8 xl:px-14 pt-8 sm:pt-10 xl:pt-12 pb-20 lg:pb-24 max-w-[760px]">
                        {s.eyebrow && <p className="text-[16px] sm:text-[18px] xl:text-[20px] font-semibold text-brand-yellow-dark">{s.eyebrow}</p>}
                        <h2 className="mt-2 text-[22px] sm:text-[28px] xl:text-[38px] leading-[1.15] font-bold text-gray-900">{s.title}</h2>
                        {(s.paragraphs || []).map((p, k) => (
                            <p key={k} className="mt-4 text-[15px] xl:text-[17px] leading-relaxed text-gray-800 max-w-[620px]">{p}</p>
                        ))}
                        {s.tagline && <p className="mt-5 text-[16px] xl:text-[18px] font-bold text-[#17335c] [text-shadow:0_0_8px_rgba(255,255,255,0.95),0_0_2px_rgba(255,255,255,0.9)]">{s.tagline}</p>}
                    </div>}
                </div>
            ))}

            {count > 1 && (
                <div className="absolute bottom-6 inset-x-0 z-20 flex items-center justify-center gap-4" dir="ltr">
                    <button type="button" aria-label="Previous slide" onClick={() => go(index - 1)} className="w-8 h-8 rounded-full bg-white/80 hover:bg-brand-yellow text-gray-900 flex items-center justify-center shadow-sm transition-colors cursor-pointer"><ChevronLeft size={18} /></button>
                    <div className="flex items-center gap-2">
                        {slides.map((_, i) => (
                            <button key={i} type="button" aria-label={`Slide ${i + 1}`} aria-current={i === index} onClick={() => go(i)}
                                className={`h-2.5 rounded-full transition-all cursor-pointer ${i === index ? "w-7 bg-brand-yellow" : "w-2.5 bg-white/90 ring-1 ring-gray-400/60 hover:bg-white"}`} />
                        ))}
                    </div>
                    <button type="button" aria-label="Next slide" onClick={() => go(index + 1)} className="w-8 h-8 rounded-full bg-white/80 hover:bg-brand-yellow text-gray-900 flex items-center justify-center shadow-sm transition-colors cursor-pointer"><ChevronRight size={18} /></button>
                </div>
            )}
        </section>
    );
}
