"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

type ViewportFitProps = {
    children: React.ReactNode;
    className?: string;
    /**
     * Pixels to subtract from the viewport height (e.g., fixed header height)
     * Defaults to 64px.
     */
    offset?: number;
    /**
     * When 'parent', the container uses 100% of parent height (recommended when parent already
     * constrains height, e.g., app shell areas). When 'viewport', it uses window height - offset.
     */
    mode?: "viewport" | "parent";
};

/**
 * A container that only enables vertical scrolling when its content
 * does not fully fit in the available viewport height. If content fits,
 * the scrollbar is hidden and the container is non-scrollable.
 */
export default function ViewportFit({
    children,
    className = "",
    offset = 64,
    mode = "viewport",
}: ViewportFitProps) {
    const ref = useRef<HTMLDivElement | null>(null);
    const [shouldScroll, setShouldScroll] = useState(false);

    // Measure content vs container and decide whether scroll is needed
    const measure = () => {
        const el = ref.current;
        if (!el) return;
        let needsScroll = el.scrollHeight > el.clientHeight + 1; // +1 to avoid sub-pixel flicker

        // Fallback: if last child extends beyond container bottom, require scroll
        if (!needsScroll) {
            const last = el.lastElementChild as HTMLElement | null;
            if (last) {
                const containerRect = el.getBoundingClientRect();
                const lastRect = last.getBoundingClientRect();
                if (lastRect.bottom > containerRect.bottom - 1) {
                    needsScroll = true;
                }
            }
        }

        setShouldScroll(needsScroll);
    };

    useLayoutEffect(() => {
        measure();
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        // Re-measure on resize
        const onResize = () => measure();
        window.addEventListener("resize", onResize);

        // Re-measure when children resize (charts/images load, etc.)
        const ro = new ResizeObserver(() => measure());
        // Observe container and all current children
        ro.observe(el);
        el.querySelectorAll("*").forEach(node => ro.observe(node as Element));

        // Re-measure when DOM nodes are added/removed within the container
        const mo = new MutationObserver(() => {
            // Observe any newly added elements
            el.querySelectorAll("*").forEach(node =>
                ro.observe(node as Element)
            );
            measure();
        });
        mo.observe(el, { childList: true, subtree: true });

        // One more async tick to catch late mounts (e.g., charts)
        const t = window.setTimeout(measure, 0);

        return () => {
            window.removeEventListener("resize", onResize);
            ro.disconnect();
            mo.disconnect();
            window.clearTimeout(t);
        };
    }, []);

    const heightStyle =
        mode === "parent"
            ? { height: "100%" }
            : { height: `calc(100vh - ${offset}px)` };

    return (
        <div
            ref={ref}
            style={heightStyle}
            className={`${shouldScroll ? "overflow-y-auto" : "overflow-hidden"} ${className}`}
        >
            {children}
        </div>
    );
}
