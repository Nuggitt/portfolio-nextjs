"use client";

import { useEffect, useRef } from "react";

// Site-wide sparkle trail behind the mouse cursor. Mouse/pen only (no touch),
// disabled for prefers-reduced-motion. The rAF loop only runs while particles
// are alive, so an idle page costs nothing.

// Same hues per index; light mode uses deeper shades to stay visible on white.
const COLORS_DARK = ["#818cf8", "#a78bfa", "#38bdf8", "#f0abfc", "#fde68a"];
const COLORS_LIGHT = ["#6366f1", "#8b5cf6", "#0ea5e9", "#d946ef", "#f59e0b"];
const MAX_PARTICLES = 140;

function drawStar(ctx, x, y, r, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.lineTo(0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export default function CursorSparkles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(any-pointer: fine)");

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const particles = [];
    let raf = 0;
    let last = null;
    let dpr = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    }

    function spawn(x, y, speed) {
      const count = Math.min(3, 1 + Math.floor(speed / 18));
      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.8,
          vy: Math.random() * -0.6 - 0.1,
          r: 3 + Math.random() * 5,
          rot: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.15,
          life: 0,
          ttl: 650 + Math.random() * 500,
          color: (Math.random() * COLORS_DARK.length) | 0,
          twinkle: Math.random() * Math.PI * 2,
        });
      }
    }

    let prevT = performance.now();
    function frame(t) {
      const dt = Math.min(48, t - prevT);
      prevT = t;
      const dark = document.documentElement.classList.contains("dark");

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = dark ? "lighter" : "source-over";

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.ttl) {
          particles.splice(i, 1);
          continue;
        }
        const k = dt / 16;
        p.vy += 0.02 * k; // gentle gravity
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.rot += p.spin * k;

        const progress = p.life / p.ttl;
        const fade = 1 - progress;
        const twinkle = 0.65 + 0.35 * Math.sin(p.twinkle + p.life / 60);
        const r = p.r * (0.4 + 0.6 * fade);

        ctx.globalAlpha = fade * twinkle * (dark ? 0.95 : 0.85);
        ctx.fillStyle = (dark ? COLORS_DARK : COLORS_LIGHT)[p.color];
        drawStar(ctx, p.x, p.y, r, p.rot);
        // soft glow core
        ctx.globalAlpha *= 0.35;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      raf = particles.length ? requestAnimationFrame(frame) : 0;
    }

    function onMove(e) {
      if (e.pointerType === "touch") return;
      const x = e.clientX;
      const y = e.clientY;
      const dist = last ? Math.hypot(x - last.x, y - last.y) : 0;
      if (!last || dist > 6) {
        spawn(x, y, dist);
        last = { x, y };
      }
      if (!raf) {
        prevT = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }

    function onLeave() {
      last = null;
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60]"
    />
  );
}
