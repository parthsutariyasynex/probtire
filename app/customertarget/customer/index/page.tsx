"use client";

// Target page — Magento's own address /customertarget/customer/index (Klever_CustomerTarget).
// "View by" (Category / Sub Category) + "Annual v/s Category" (year) with a gauge per category and a
// table, then "Quarter v/s Category" (year + quarter) the same way. Data: kleverCustomerTargetList.
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Sidebar from "@/components/Sidebar";
import PortalDropdown from "@/components/PortalDropdown";
import TargetGauge from "@/components/target/TargetGauge";
import { TargetSkeleton, SidebarSkeleton } from "@/components/skeletons";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { redirectToLogin } from "@/utils/helpers";

interface AnnualRow {
    category: string;
    sub_category: string | null;
    name: string;
    year: number;
    target: number;
    achieved: number;
    achieved_percent: number;
}
interface QuarterRow extends AnnualRow {
    quarter: number;
}
interface TargetData {
    is_visible: boolean;
    search_by?: string;
    annual_vs_category: AnnualRow[];
    quarter_vs_category: QuarterRow[];
}

// Magento pages the quarter list by pageSize; ask for everything so the page shows every quarter.
const PAGE_SIZE = 1000;

const latest = (years: number[]) => (years.length ? Math.max(...years) : 0);
const sortedUnique = (values: number[], dir: 1 | -1) => Array.from(new Set(values)).sort((a, b) => (a - b) * dir);

export default function TargetPage() {
    const { t, isRtl } = useTranslation();
    const lp = useLocalePath();
    const router = useRouter();
    const { status } = useSession();

    const [viewBy, setViewBy] = useState<"category" | "sub_category">("category");
    const [data, setData] = useState<TargetData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    // "" = nothing picked yet → the latest year (and all quarters).
    const [annualYear, setAnnualYear] = useState("");
    const [quarterYear, setQuarterYear] = useState("");
    const [quarter, setQuarter] = useState("");

    useEffect(() => {
        if (status === "unauthenticated") redirectToLogin(router);
    }, [status, router]);

    useEffect(() => {
        if (status !== "authenticated") return;
        let cancelled = false;
        setLoading(true);
        setError(false);
        fetch(`/api/kleverapi/customer-target?searchBy=${viewBy}&pageSize=${PAGE_SIZE}&currentPage=1`)
            .then(async (res) => {
                const json = await res.json().catch(() => null);
                if (!res.ok || !json) throw new Error("target");
                return json as TargetData;
            })
            .then((json) => {
                if (cancelled) return;
                // Magento shows this page only to Master Company dealers that have targets.
                if (json.is_visible === false) {
                    router.replace(lp("/customer/account"));
                    return;
                }
                setData(json);
                setLoading(false);
            })
            .catch(() => {
                if (cancelled) return;
                setError(true);
                setLoading(false);
            });
        return () => { cancelled = true; };
    }, [status, viewBy, attempt]);

    const annual = data?.annual_vs_category ?? [];
    const quarterly = data?.quarter_vs_category ?? [];

    const annualYears = useMemo(() => sortedUnique(annual.map((r) => r.year), -1), [annual]);
    const quarterYears = useMemo(() => sortedUnique(quarterly.map((r) => r.year), -1), [quarterly]);

    // Selected years fall back to the latest one Magento has data for.
    const shownAnnualYear = annualYears.includes(Number(annualYear)) ? Number(annualYear) : latest(annualYears);
    const shownQuarterYear = quarterYears.includes(Number(quarterYear)) ? Number(quarterYear) : latest(quarterYears);
    // Q1–Q4 are always offered (as on Magento's page), also for quarters that have no data yet.
    const quarters = useMemo(
        () => sortedUnique([1, 2, 3, 4, ...quarterly.filter((r) => r.year === shownQuarterYear).map((r) => r.quarter)], 1),
        [quarterly, shownQuarterYear],
    );
    const shownQuarter = quarters.includes(Number(quarter)) ? Number(quarter) : 0;

    // "Sub Category" view: the tables get a separate Sub Category column next to Category.
    const showSub = data?.search_by === "sub_category";
    const annualRows = annual.filter((r) => r.year === shownAnnualYear);
    const quarterRows = quarterly.filter((r) => r.year === shownQuarterYear && (!shownQuarter || r.quarter === shownQuarter));

    const heading = "text-h3-sm md:text-h3 font-bold text-black uppercase mb-1.5 md:mb-3 ltr:text-left rtl:text-right";
    const th = "px-2 sm:px-3 py-2.5 text-label break-words md:text-body font-bold text-black border-b border-[#ddd]";
    const td = "px-2 sm:px-3 py-2 text-label break-words md:text-body text-black border-t border-[#eee]";
    const num = "ltr:text-right rtl:text-left";

    const wrapper = (children: React.ReactNode) => (
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
            <Sidebar />
            <main className="flex-1 min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-surface min-h-0 font-rubik" dir={isRtl ? "rtl" : "ltr"}>
                {children}
            </main>
        </div>
    );

    if (status === "loading" || (loading && !data && !error)) {
        return (
            <div className="flex-1 flex flex-col md:flex-row min-h-0 w-full bg-surface font-rubik">
                <SidebarSkeleton />
                <main className="flex-1 min-w-0"><TargetSkeleton /></main>
            </div>
        );
    }

    if (error || !data) {
        return wrapper(
            <div className="bg-red-50 border border-red-100 text-red-700 p-4 md:p-8 rounded-md flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="text-body-lg font-medium flex-1">{t("m.sorry-there-has-been-an-error-processing-your-request-please-try-again-later")}</span>
                <button onClick={() => setAttempt((n) => n + 1)} className="px-4 py-1.5 bg-white border border-red-200 text-body text-red-700 hover:bg-red-100 transition-colors rounded-xs cursor-pointer">
                    {t("common.tryAgain")}
                </button>
            </div>,
        );
    }

    return wrapper(
        <div className={`w-full space-y-8 ${loading ? "opacity-60 pointer-events-none transition-opacity" : ""}`}>
            <h1 className="text-h3 md:text-h1-sm font-semibold text-black uppercase tracking-tight">{t("target.title")}</h1>

            {/* View by + Annual v/s Category */}
            <section className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[repeat(2,minmax(0,410px))] gap-4 md:gap-8">
                    {/* justify-end: each title sits right above its own dropdown, so when one title wraps onto two lines
                        both titles still end on the same line and both dropdowns start on the same line */}
                    <div className="flex flex-col justify-end">
                        <h2 className={heading}>{t("target.viewBy")}</h2>
                        <div>
                            <PortalDropdown
                                yellow
                                value={viewBy}
                                onChange={(v) => setViewBy(v === "sub_category" ? "sub_category" : "category")}
                                options={[
                                    { label: t("target.category"), value: "category" },
                                    { label: t("target.subCategory"), value: "sub_category" },
                                ]}
                            />
                        </div>
                    </div>
                    <div className="flex flex-col justify-end">
                        <h2 className={heading}>{t("target.annualVsCategory")}</h2>
                        <div>
                            <PortalDropdown
                                yellow
                                value={String(shownAnnualYear || "")}
                                onChange={setAnnualYear}
                                options={annualYears.map((y) => ({ label: String(y), value: String(y) }))}
                                placeholder={t("target.year")}
                                ltrLabels
                            />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
                    {annualRows.map((r, i) => (
                        <TargetGauge key={`${r.name}-${i}`} label={r.name} target={r.target} achieved={r.achieved} />
                    ))}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full border border-[#ddd] bg-white">
                        <thead>
                            <tr className="bg-white">
                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("target.category")}</th>
                                {showSub && <th className={`${th} ltr:text-left rtl:text-right`}>{t("target.subCategory")}</th>}
                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("target.year")}</th>
                                <th className={`${th} ${num}`}>{t("target.targetQty")}</th>
                                <th className={`${th} ${num}`}>{t("target.achievedQty")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {annualRows.map((r, i) => (
                                <tr key={`${r.name}-${i}`}>
                                    <td className={`${td} ltr:text-left rtl:text-right`}>{r.category}</td>
                                    {showSub && <td className={`${td} ltr:text-left rtl:text-right`}>{r.sub_category}</td>}
                                    <td className={`${td} ltr:text-left rtl:text-right`}>{r.year}</td>
                                    <td className={`${td} ${num}`}>{r.target}</td>
                                    <td className={`${td} ${num}`}>{r.achieved}</td>
                                </tr>
                            ))}
                            {annualRows.length === 0 && (
                                <tr><td colSpan={showSub ? 5 : 4} className={`${td} text-center text-gray-500`}>{t("target.noData")}</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <hr className="border-[#ddd]" />

            {/* Quarter v/s Category */}
            <section className="space-y-4">
                <h2 className={heading}>{t("target.quarterVsCategory")}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[repeat(2,minmax(0,410px))] gap-4 md:gap-8">
                    <PortalDropdown
                        yellow
                        value={String(shownQuarterYear || "")}
                        onChange={(v) => { setQuarterYear(v); setQuarter(""); }}
                        options={quarterYears.map((y) => ({ label: String(y), value: String(y) }))}
                        placeholder={t("target.year")}
                        ltrLabels
                    />
                    <PortalDropdown
                        yellow
                        value={shownQuarter ? String(shownQuarter) : ""}
                        onChange={setQuarter}
                        options={[
                            { label: t("target.selectQuarter"), value: "" },
                            ...quarters.map((q) => ({ label: `Q${q}`, value: String(q) })),
                        ]}
                        placeholder={t("target.selectQuarter")}
                        ltrLabels
                    />
                </div>

                {shownQuarter > 0 && quarterRows.length === 0 && (
                    <p className="text-body-lg md:text-body font-medium text-black ltr:text-left rtl:text-right py-2">
                        {t("target.noQuarterData").replace("{0}", String(shownQuarter))}
                    </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
                    {quarterRows.map((r, i) => (
                        <TargetGauge key={`${r.name}-${r.quarter}-${i}`} label={`${r.name} (Q${r.quarter})`} target={r.target} achieved={r.achieved} />
                    ))}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full border border-[#ddd] bg-white">
                        <thead>
                            <tr className="bg-white">
                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("target.category")}</th>
                                {showSub && <th className={`${th} ltr:text-left rtl:text-right`}>{t("target.subCategory")}</th>}
                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("target.quarter")}</th>
                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("target.year")}</th>
                                <th className={`${th} ${num}`}>{t("target.targetQty")}</th>
                                <th className={`${th} ${num}`}>{t("target.achievedQty")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {quarterRows.map((r, i) => (
                                <tr key={`${r.name}-${r.quarter}-${i}`}>
                                    <td className={`${td} ltr:text-left rtl:text-right`}>{r.category}</td>
                                    {showSub && <td className={`${td} ltr:text-left rtl:text-right`}>{r.sub_category}</td>}
                                    <td className={`${td} ltr:text-left rtl:text-right`}>{r.quarter}</td>
                                    <td className={`${td} ltr:text-left rtl:text-right`}>{r.year}</td>
                                    <td className={`${td} ${num}`}>{r.target}</td>
                                    <td className={`${td} ${num}`}>{r.achieved}</td>
                                </tr>
                            ))}
                            {quarterRows.length === 0 && (
                                <tr><td colSpan={showSub ? 6 : 5} className={`${td} text-center text-gray-500`}>{shownQuarter > 0 ? t("target.noQuarterData").replace("{0}", String(shownQuarter)) : t("target.noData")}</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>,
    );
}
