"use client";

import { useLayoutEffect } from "react";

/**
 * Reusable hook to lock body scroll when a component (like a modal) is mounted.
 * Prevents background scrolling and layout shifts.
 * 
 * @param lock - boolean to determine if scroll should be locked
 */
// Number of consumers that currently want the page scroll locked.
let lockCount = 0;

// Every scroll lock in the app (modals, drawers, the mobile menu) must go through this hook.
// The last one to release always sets overflow back to "" - it never restores a saved value, because a
// saved value could be "hidden" (captured while another lock was active), which left the page unscrollable.
export function useLockBodyScroll(lock: boolean = true) {
    useLayoutEffect(() => {
        if (!lock) return;

        lockCount++;
        document.body.style.overflow = "hidden";

        return () => {
            lockCount = Math.max(0, lockCount - 1);
            if (lockCount === 0) {
                document.body.style.overflow = "";
            }
        };
    }, [lock]);
}
