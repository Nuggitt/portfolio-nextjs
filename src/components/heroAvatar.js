"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

function Placeholder() {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-24 w-24 animate-pulse rounded-full bg-gradient-to-br from-indigo-500/30 via-violet-500/30 to-sky-400/30" />
    </div>
  );
}

// three.js is client-only and heavy: load it after the page is interactive.
const CodingAvatarScene = dynamic(() => import("./codingAvatarScene"), {
  ssr: false,
  loading: Placeholder,
});

export default function HeroAvatar() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);

    // Stop rendering while scrolled out of view.
    const io = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    if (ref.current) io.observe(ref.current);

    return () => {
      mq.removeEventListener("change", onChange);
      io.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      className="hero-scene"
      role="img"
      aria-label="3D avatar of Philip coding on a laptop at his desk"
    >
      <CodingAvatarScene active={visible} reducedMotion={reducedMotion} />
    </div>
  );
}
