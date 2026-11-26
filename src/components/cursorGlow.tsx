"use client";

import { useEffect, useRef } from "react";

// Soft background light that follows the mouse with a slight ease.
// Mouse/pen only, off for prefers-reduced-motion; the rAF loop stops as soon
// as the glow has caught up with the cursor.
export default function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(any-pointer: fine)").matches;
    if (!el || reduce || !finePointer) return;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 3 };
    const pos = { ...target };
    let raf = 0;

    function tick() {
      pos.x += (target.x - pos.x) * 0.12;
      pos.y += (target.y - pos.y) * 0.12;
      el!.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      const settled = Math.abs(target.x - pos.x) < 0.5 && Math.abs(target.y - pos.y) < 0.5;
      raf = settled ? 0 : requestAnimationFrame(tick);
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      target.x = e.clientX;
      target.y = e.clientY;
      el!.dataset.visible = "true";
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function onLeave() {
      el!.dataset.visible = "false";
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <div ref={ref} className="cursor-glow" aria-hidden />;
}
