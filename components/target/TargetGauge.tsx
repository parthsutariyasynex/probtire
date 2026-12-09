"use client";

import { useEffect, useState } from "react";

// One gauge card of the Target page: a half-circle dial from 0 to the target — the yellow part is
// what was achieved, the black part what is still open — with the needle at the achieved value, the
// achieved quantity above the needle, "0" and the target below, and the name on a yellow bar.
// When the page loads (and whenever the numbers change) the needle starts like a car's dashboard:
// it swings from 0 up to the end of the dial, then settles on the achieved value.
interface TargetGaugeProps {
    label: string;
    target: number;
    achieved: number;
}

const W = 240;
const H = 132;
const CX = 120;
const CY = 108;
const R_OUT = 80;
const R_IN = 56;

const point = (radius: number, angle: number) => ({
    x: CX + radius * Math.cos(angle),
    y: CY - radius * Math.sin(angle),
});

// Ring segment between two angles (π = left end, 0 = right end), drawn over the top.
function segment(from: number, to: number): string {
    const a = point(R_OUT, from);
    const b = point(R_OUT, to);
    const c = point(R_IN, to);
    const d = point(R_IN, from);
    return `M ${a.x} ${a.y} A ${R_OUT} ${R_OUT} 0 0 1 ${b.x} ${b.y} L ${c.x} ${c.y} A ${R_IN} ${R_IN} 0 0 0 ${d.x} ${d.y} Z`;
}

const SWEEP_UP_MS = 800;
const SETTLE_MS = 900;
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

export default function TargetGauge({ label, target, achieved }: TargetGaugeProps) {
    // Share of the target that was reached (0..1). More than the target fills the whole dial.
    const end = target > 0 ? Math.min(Math.max(achieved / target, 0), 1) : 0;
    // Where the needle is right now (starts at 0 and runs the start-up sweep).
    const [fraction, setFraction] = useState(0);
    const [shown, setShown] = useState(0);

    useEffect(() => {
        const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (reduce || end === 0) {
            setFraction(end);
            setShown(achieved);
            return;
        }
        let frame = 0;
        const startedAt = performance.now();
        const tick = (now: number) => {
            const elapsed = now - startedAt;
            let f: number;
            if (elapsed < SWEEP_UP_MS) {
                f = easeInOut(elapsed / SWEEP_UP_MS); // 0 → full dial
            } else if (elapsed < SWEEP_UP_MS + SETTLE_MS) {
                f = 1 - (1 - end) * easeOut((elapsed - SWEEP_UP_MS) / SETTLE_MS); // full dial → achieved value
            } else {
                setFraction(end);
                setShown(achieved);
                return;
            }
            setFraction(f);
            setShown(Math.round(f * target));
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [end, achieved, target]);

    const angle = Math.PI * (1 - fraction);

    const tip = point(R_IN + 6, angle);
    // Needle: a thin triangle from the hub to the tip.
    const left = point(5, angle + Math.PI / 2);
    const right = point(5, angle - Math.PI / 2);
    const valuePos = point(R_OUT + 12, angle);
    const slotX = (R_OUT + R_IN) / 2;

    return (
        <div className="bg-white border border-brand-yellow flex flex-col min-w-0 w-full max-w-[340px] mx-auto" dir="ltr">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-w-[260px] mx-auto" role="img" aria-label={`${label}: ${achieved} / ${target}`}>
                {fraction > 0 && <path d={segment(Math.PI, angle)} className="fill-brand-yellow" />}
                {fraction < 1 && <path d={segment(angle, 0)} className="fill-black" />}
                <polygon points={`${left.x},${left.y} ${tip.x},${tip.y} ${right.x},${right.y}`} className="fill-black" />
                <circle cx={CX} cy={CY} r={7} className="fill-black" />
                <text x={valuePos.x} y={valuePos.y} textAnchor="middle" className="fill-black" fontSize="13" fontWeight="500">{shown}</text>
                <text x={CX - slotX} y={CY + 20} textAnchor="middle" className="fill-black" fontSize="13">0</text>
                <text x={CX + slotX} y={CY + 20} textAnchor="middle" className="fill-black" fontSize="13">{target}</text>
            </svg>
            <div className="bg-brand-yellow text-black text-center font-bold text-label md:text-body px-2 py-3 mt-auto break-words">{label}</div>
        </div>
    );
}
