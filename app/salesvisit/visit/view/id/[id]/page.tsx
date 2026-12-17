"use client";

// Sales Visit view — Magento's /salesvisit/visit/view/id/<id>/ (Supervisor Review, Remarks History, Visit Details).

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Sidebar from "@/components/Sidebar";
import SalesVisitDetail from "@/components/sales-visit/SalesVisitDetail";
import { SidebarSkeleton, FormSkeleton } from "@/components/skeletons";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { redirectToLogin } from "@/utils/helpers";

export default function SalesVisitViewPage() {
    const router = useRouter();
    const lp = useLocalePath();
    const { status } = useSession();
    const { isRtl } = useTranslation();
    const params = useParams<{ id: string }>();
    const visitId = Number(params?.id);

    useEffect(() => {
        if (status === "unauthenticated") redirectToLogin(router);
    }, [status, router]);

    if (status !== "authenticated") {
        return (
            <div className="flex flex-col lg:flex-row flex-1 min-h-0 w-full bg-white font-rubik">
                <SidebarSkeleton />
                <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
                    <div className="max-w-[780px]"><FormSkeleton fields={8} /></div>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col lg:flex-row flex-1 min-h-0 w-full bg-surface font-rubik">
            <Sidebar />
            <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white" dir={isRtl ? "rtl" : "ltr"}>
                <SalesVisitDetail
                    visitId={Number.isInteger(visitId) && visitId > 0 ? visitId : 0}
                    isRtl={isRtl}
                    onBack={() => router.push(lp("/salesvisit/visit/index"))}
                />
            </main>
        </div>
    );
}
