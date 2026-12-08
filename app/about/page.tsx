import React from "react";
import { getCurrentStore } from "@/lib/store/store-config";
import { getAboutPage } from "@/src/lib/cmsPages";
import { serverT } from "@/src/lib/serverDict";
import CmsBanner from "@/components/CmsBanner";
import CmsUnavailable from "@/components/CmsUnavailable";

// About Us — banner, title and text come from the Magento CMS page "about-us" of the
// selected website and language. No page in Magento → "content not available".
export const dynamic = "force-dynamic";

export default async function AboutPage() {
    const { store, locale } = await getCurrentStore();
    const t = serverT(locale);
    const isRtl = locale === "ar";
    const page = await getAboutPage(store);

    if (!page) {
        return <CmsUnavailable title={t("about.title")} message={t("cms.unavailable")} rtl={isRtl} />;
    }

    return (
        <div className="bg-white">
            {/* Banner Section */}
            {page.banner && (
                <CmsBanner banner={page.banner} alt={page.title} className="relative w-full h-[300px] md:h-auto md:aspect-[1520.8/269.18]" />
            )}

            {/* Content Section */}
            <div className="max-w-[1200px] mx-auto px-6 mt-8 sm:mt-12 md:mt-20 pb-20" dir={isRtl ? "rtl" : "ltr"}>
                <h1 className="text-[22px] sm:text-[26px] md:text-h1 font-bold text-center mb-10 tracking-wide text-black uppercase">
                    {page.title}
                </h1>

                <div
                    className={`text-black font-normal text-body-lg sm:text-body-xl md:text-h3-sm leading-[1.5] max-w-[1000px] mx-auto
                        [&>br]:hidden [&_p]:mb-3 [&_p:last-child]:mb-0 [&_li_p]:mb-0 [&_h2]:font-bold [&_h3]:font-bold [&_h4]:font-bold [&_h2_strong]:font-bold [&_h3_strong]:font-bold [&_h4_strong]:font-bold [&_h3]:mt-6 [&_h3]:mb-2 [&>h3:first-child]:mt-0
                        [&_ol]:list-decimal [&_ul]:list-disc [&_ol]:ps-6 [&_ul]:ps-6 [&_ol]:mb-3 [&_ul]:mb-3 [&_li]:mb-1
                        [&_a]:underline [&_a]:decoration-brand-yellow
                        ${isRtl ? "text-right" : "text-center md:text-left"}`}
                    // Sanitized in src/lib/cmsPages.ts (formatting tags only).
                    dangerouslySetInnerHTML={{ __html: page.bodyHtml }}
                />
            </div>
        </div>
    );
}
