"use client";

import { localeNames, locales, type Locale } from "@/lib/i18n/config";

// The "EN | AR" language pill of the navbar (components/LanguageSwitcher.tsx): a grey capsule with the
// active language in a yellow capsule. Presentational — the page decides what choosing a language does
// (the login page and /btaccount have no store code, so they switch with ?lang= — see their handlers).
// Always laid out EN | AR, also on right-to-left pages.

type Props = {
    current: Locale;
    onChange: (next: Locale) => void;
    disabled?: boolean;
};

export default function LanguagePill({ current, onChange, disabled = false }: Props) {
    return (
        <div dir="ltr" className="flex items-center gap-1 bg-gray-100 rounded-full p-0.5" role="group" aria-label="Language">
            {locales.map((locale) => (
                <button
                    key={locale}
                    type="button"
                    disabled={disabled}
                    onClick={() => { if (locale !== current) onChange(locale); }}
                    aria-pressed={current === locale}
                    aria-label={`Switch to ${localeNames[locale]}`}
                    title={localeNames[locale]}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 cursor-pointer disabled:cursor-wait ${current === locale
                        ? "bg-brand-yellow text-white shadow-sm"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-200"}`}
                >
                    {locale === "en" ? "EN" : "AR"}
                </button>
            ))}
        </div>
    );
}
