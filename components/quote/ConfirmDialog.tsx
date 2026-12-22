"use client";
import React, { useEffect } from "react";
import { X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

// Small yes/no dialog: yellow header with a close button, message, OK (yellow) and Cancel (black).
export default function ConfirmDialog({ open, title, message, busy, okLabel, onOk, onCancel }: {
    open: boolean; title: string; message: string; busy?: boolean; okLabel?: string; onOk: () => void; onCancel: () => void;
}) {
    const { t } = useTranslation();
    useEffect(() => {
        if (!open) return;
        const k = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
        window.addEventListener("keydown", k);
        return () => window.removeEventListener("keydown", k);
    }, [open, onCancel]);
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4" onClick={onCancel}>
            <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-full max-w-[400px] bg-white rounded-2xl overflow-hidden shadow-2xl">
                <div className="bg-brand-yellow px-5 py-3 flex items-center justify-between">
                    <h2 className="flex-1 text-center text-body font-black text-on-brand uppercase tracking-wide">{title}</h2>
                    <button onClick={onCancel} aria-label={t("common.close")} className="w-7 h-7 rounded-full bg-black text-brand-yellow flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-all"><X size={14} strokeWidth={3} /></button>
                </div>
                <div className="px-6 py-6 text-center">
                    <p className="text-body text-black mb-6">{message}</p>
                    <div className="flex justify-center gap-3">
                        <button onClick={onOk} disabled={busy} className="min-w-[100px] px-6 py-2.5 bg-brand-yellow text-on-brand text-label font-black uppercase tracking-wider rounded-sm hover:bg-brand-yellow-dark active:scale-95 transition-all cursor-pointer disabled:opacity-60">{okLabel || t("common.ok")}</button>
                        <button onClick={onCancel} disabled={busy} className="min-w-[100px] px-6 py-2.5 bg-black text-white text-label font-black uppercase tracking-wider rounded-sm hover:bg-gray-800 active:scale-95 transition-all cursor-pointer disabled:opacity-60">{t("common.cancel")}</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
