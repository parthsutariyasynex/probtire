"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Hourglass } from "lucide-react";
import PortalDropdown from "@/components/PortalDropdown";
import { AccountSkeleton } from "@/components/skeletons";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import type { MagentoAccountBox, MagentoAccountLink, MagentoAccountPage } from "@/src/lib/magentoOrderView";

// ─── Sales Person: My Account exactly as Magento's own page shows it ───────────────────────────
// Magento's blocks, box titles, lines, year switch, credit tiles and links for this login and
// store view (GET /api/kleverapi/my-account?view=magento). Used only for the Sales Person account.

const salesFetcher = async ([url, token]: [string, string, number]) => {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

const SP_CARD = "border border-gray-300 bg-white shadow-sm rounded-none";
const SP_HEADER = "bg-[#f5f5f5] px-4 py-3 border-b border-gray-300 text-black font-bold uppercase text-body";
const SP_BUTTON = "w-full md:w-auto text-center bg-brand-yellow hover:bg-brand-yellow-dark text-on-brand text-body-sm font-bold px-6 py-2 uppercase transition-all rounded-sm whitespace-nowrap cursor-pointer";
// Magento's three credit tiles, in Magento's order: total, used, available.
const SP_CREDIT_COLORS = [
    { icon: "bg-[#2980b9]", body: "bg-[#3498db]" },
    { icon: "bg-[#c0392b]", body: "bg-[#e74c3c]" },
    { icon: "bg-[#16a085]", body: "bg-[#1abc9c]" },
];

function SalesPersonLines({ lines }: { lines: MagentoAccountBox["lines"] }) {
    return (
        <>
            {lines.map((l, i) => (
                <p key={i}>
                    {l.href ? <a href={l.href} className="hover:text-brand-yellow"><bdi>{l.text}</bdi></a> : <bdi>{l.text}</bdi>}
                </p>
            ))}
        </>
    );
}

// "Targets and Achievements": Magento's page fills this box with a script, so its HTML has no numbers.
// The numbers come from kleverTargetsAchievements (year list + the chosen year), read with the page's own token.
const money = (v: unknown) => {
    const n = Number(String(v ?? "").replace(/,/g, ""));
    return Number.isFinite(n) ? n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "N/A";
};

function TargetsBox({ token, box }: { token: string; box: MagentoAccountBox }) {
    const { t } = useTranslation();
    const [years, setYears] = useState<number[]>([]);
    const [year, setYear] = useState("");
    const [row, setRow] = useState<any>(null);
    // true once Magento has answered: only then can "no years" mean "no data" (not "still loading")
    const [loaded, setLoaded] = useState(false);
    // currency code from Magento's own line ("Incentive: SAR 0.00")
    const currency = box.lines.map((l) => l.text.match(/Incentive:\s*([A-Za-z]{3})\b/)?.[1]).find(Boolean) ?? "";

    useEffect(() => {
        let alive = true;
        fetch(`/api/kleverapi/targets-achievements${year ? `?year=${year}` : ""}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
                if (!alive) return;
                if (!d) { setLoaded(true); return; }
                const list: number[] = (d.available_years ?? []).map(Number);
                setYears(list);
                const pick = year ? Number(year) : list.length ? Math.max(...list) : 0;
                if (!year && pick) setYear(String(pick));
                const entries: any[] = d.years ?? [];
                setRow(entries.find((e) => Number(e.year) === pick) ?? entries[0] ?? null);
                setLoaded(true);
            })
            .catch(() => { if (alive) setLoaded(true); /* the box stays on N/A */ });
        return () => { alive = false; };
    }, [token, year]);

    // Magento: no year to pick -> the dropdown reads "No Data" and a line says there are no records.
    const noData = loaded && years.length === 0;
    return (
        <div className={SP_CARD}>
            <div className={`${SP_HEADER} flex justify-between items-center gap-3`}>
                <span>{box.title}</span>
                <PortalDropdown
                    value={year}
                    placeholder={noData ? t("m.no-data") : undefined}
                    disabled={noData}
                    yellow={noData}
                    onChange={(v) => setYear(v)}
                    options={years.map((y) => ({ value: String(y), label: String(y) }))}
                    className="w-[110px] normal-case font-normal"
                    minWidth={90}
                    compact
                />
            </div>
            <div className="p-3 md:p-5 text-body text-gray-700 space-y-2.5 font-medium leading-relaxed">
                <p>{t("m.sales-targets")}: {row ? money(row.sales_target) : "N/A"}</p>
                <p>{t("m.achievements")}: {row ? money(row.achievement) : "N/A"}</p>
                <p>{t("m.incentive")}: {currency} {money(row?.incentive ?? 0)}</p>
                <p>{t("m.customer-incentive")}: {currency} {money(row?.customer_incentive ?? 0)}</p>
                {noData && <p className="text-gray-400 font-normal">{t("m.no-target-achievement-records")}</p>}
            </div>
        </div>
    );
}

export default function MagentoAccountView({ token, onEditBusinessOverview, refreshKey = 0, hideProfileActions = false }: { token: string; onEditBusinessOverview: () => void; refreshKey?: number; hideProfileActions?: boolean }) {
    const { t, isRtl } = useTranslation();
    const lp = useLocalePath();
    const [years, setYears] = useState<Record<string, string>>({});
    const { data, error, isLoading, mutate } = useSWR<MagentoAccountPage>(
        ["/api/kleverapi/my-account?view=magento", token, refreshKey],
        salesFetcher,
        { revalidateOnFocus: false }
    );

    if (error) {
        return (
            <div className="bg-red-50 border border-red-100 text-red-700 p-4 md:p-8 rounded-md flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="text-body-lg font-medium flex-1">{t("m.sorry-there-has-been-an-error-processing-your-request-please-try-again-later")}</span>
                <button onClick={() => mutate()} className="px-4 py-1.5 bg-white border border-red-200 text-body text-red-700 hover:bg-red-100 transition-colors rounded-xs cursor-pointer">
                    {t("common.tryAgain")}
                </button>
            </div>
        );
    }
    if (isLoading || !data) return <AccountSkeleton />;

    const action = (a: MagentoAccountLink, key: string, small = false) =>
        a.kind === "business-overview" ? (
            <button key={key} type="button" onClick={onEditBusinessOverview}
                className={small ? "bg-brand-yellow hover:bg-black hover:text-white text-on-brand text-caption font-bold px-4 py-1.5 uppercase transition-all rounded-sm shadow-sm cursor-pointer" : SP_BUTTON}>
                {a.label}
            </button>
        ) : (
            <Link key={key} href={lp(a.href)} className={SP_BUTTON}>{a.label}</Link>
        );

    const box = (b: MagentoAccountBox, key: string) => {
        if (/targets\s+and\s+achievements/i.test(b.title)) return <TargetsBox key={key} token={token} box={b} />;
        // hideProfileActions: no "Edit" / "Change Password" under Contact Information
        const visibleActions = hideProfileActions ? b.actions.filter((a) => a.kind !== "edit-account" && a.kind !== "change-password") : b.actions;
        const selected = years[key] ?? b.years?.find((y) => y.selected)?.year ?? b.years?.[0]?.year;
        return (
            <div key={key} className={SP_CARD}>
                <div className={`${SP_HEADER} flex justify-between items-center gap-3`}>
                    <span>{b.title}</span>
                    {b.titleAction && action(b.titleAction, "title", true)}
                    {b.years && b.years.length > 0 && (
                        <PortalDropdown
                            value={String(selected)}
                            onChange={(v) => setYears((prev) => ({ ...prev, [key]: v }))}
                            options={b.years.map((y) => ({ value: String(y.year), label: String(y.label) }))}
                            className="w-[110px] normal-case font-normal"
                            minWidth={90}
                            compact
                        />
                    )}
                </div>
                <div className="p-3 md:p-5 text-body text-gray-700 space-y-2.5 font-medium leading-relaxed">
                    <SalesPersonLines lines={b.years ? b.years.find((y) => y.year === selected)?.lines ?? [] : b.lines} />
                    {visibleActions.length > 0 && (
                        <div className="flex flex-col md:flex-row gap-3 pt-4 md:pt-6">
                            {visibleActions.map((a, i) => action(a, String(i)))}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div dir={isRtl ? "rtl" : "ltr"}>
            {data.title && (
                <h1 className="text-h3 sm:text-[22px] md:text-[26px] font-bold text-black mb-6 md:mb-10 uppercase tracking-wide">{data.title}</h1>
            )}
            <div className="space-y-8">
                {data.sections.map((s, si) => (
                    <section key={si}>
                        {s.title && <h2 className="text-body-lg md:text-h3-sm font-bold text-black uppercase mb-3">{s.title}</h2>}
                        <hr className="border-gray-200 mb-6" />
                        {s.kind === "credit" ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                                {s.credit.map((c, i) => {
                                    const color = SP_CREDIT_COLORS[i % SP_CREDIT_COLORS.length];
                                    return (
                                        <div key={i} className="flex shadow-sm rounded-sm overflow-hidden">
                                            <div className={`w-16 md:w-20 flex items-center justify-center p-3 ${color.icon}`}>
                                                <Hourglass className="text-white w-6 h-6 md:w-8 md:h-8" />
                                            </div>
                                            <div className={`flex-1 p-3 md:p-4 flex flex-col justify-center items-end text-white ${color.body}`}>
                                                <span className="text-micro md:text-caption font-bold uppercase tracking-tight opacity-90">{c.title}</span>
                                                <bdi className="text-base md:text-xl font-bold mt-1 md:mt-1.5">{c.amount}</bdi>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className={`grid grid-cols-1 md:grid-cols-2 ${s.boxes.length > 2 ? "lg:grid-cols-3" : ""} gap-4 md:gap-6`}>
                                {s.boxes.map((b, bi) => box(b, `${si}-${bi}`))}
                            </div>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}
