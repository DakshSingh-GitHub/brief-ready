"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useSettings } from "@/lib/settings";

const COVER_SESSION_KEY = "briefready_cover_entered_v1";

function CoverWaveCanvas({ isDark }: { isDark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.6, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function onPointerMove(e: PointerEvent) {
      if (!width || !height) return;
      pointerRef.current = {
        x: e.clientX / width,
        y: e.clientY / height,
        active: true,
      };
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const start = performance.now();

    function drawRibbon(
      t: number,
      baseYRatio: number,
      amp1: number,
      amp2: number,
      thickness: number,
      phaseOffset: number,
      fillStyle: CanvasGradient | string,
      strokeStyle: string,
      lineWidth: number
    ) {
      if (!ctx) return;
      const steps = 64;
      const px = pointerRef.current.active ? (pointerRef.current.x - 0.5) * 28 : 0;
      const py = pointerRef.current.active ? (pointerRef.current.y - 0.6) * 22 : 0;

      const topPts: Array<{ x: number; y: number }> = [];
      const botPts: Array<{ x: number; y: number }> = [];

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * width;
        const wave1 = Math.sin(u * Math.PI * 2.1 + t * 0.55 + phaseOffset) * amp1;
        const wave2 = Math.cos(u * Math.PI * 1.3 - t * 0.38 + phaseOffset * 0.7) * amp2;
        const pointerPull = Math.exp(-Math.pow((u - pointerRef.current.x) * 3.2, 2)) * py;

        const centerY = height * baseYRatio + wave1 + wave2 + pointerPull;
        const localThick =
          thickness *
          (0.65 + 0.45 * Math.sin(u * Math.PI * 1.6 + t * 0.4 + phaseOffset)) +
          Math.abs(px) * 0.15;

        topPts.push({ x, y: centerY - localThick * 0.5 });
        botPts.push({ x, y: centerY + localThick * 0.5 });
      }

      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) {
        const prev = topPts[i - 1];
        const curr = topPts[i];
        ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
      }
      ctx.lineTo(topPts[topPts.length - 1].x, topPts[topPts.length - 1].y);

      for (let i = botPts.length - 1; i >= 1; i--) {
        const curr = botPts[i];
        const prev = botPts[i - 1];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + prev.x) * 0.5, (curr.y + prev.y) * 0.5);
      }
      ctx.closePath();

      ctx.fillStyle = fillStyle;
      ctx.fill();

      // Glossy top specular edge
      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) {
        const prev = topPts[i - 1];
        const curr = topPts[i];
        ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }

    function render(now: number) {
      if (!ctx) return;
      const t = reducedMotion ? 0.8 : (now - start) * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Soft ambient glow behind the wave
      const glow = ctx.createRadialGradient(
        width * 0.52,
        height * 0.68,
        width * 0.05,
        width * 0.52,
        height * 0.68,
        width * 0.65
      );
      if (isDark) {
        glow.addColorStop(0, "rgba(217, 119, 42, 0.24)");
        glow.addColorStop(0.55, "rgba(180, 83, 42, 0.10)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        glow.addColorStop(0, "rgba(255, 245, 210, 0.35)");
        glow.addColorStop(0.6, "rgba(255, 195, 100, 0.12)");
        glow.addColorStop(1, "rgba(255, 140, 40, 0)");
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Back translucent ribbon
      const backGrad = ctx.createLinearGradient(0, height * 0.45, width, height * 0.85);
      if (isDark) {
        backGrad.addColorStop(0, "rgba(196, 90, 32, 0.28)");
        backGrad.addColorStop(0.5, "rgba(235, 142, 58, 0.38)");
        backGrad.addColorStop(1, "rgba(180, 83, 42, 0.26)");
      } else {
        backGrad.addColorStop(0, "rgba(255, 235, 195, 0.30)");
        backGrad.addColorStop(0.5, "rgba(255, 248, 225, 0.44)");
        backGrad.addColorStop(1, "rgba(255, 220, 150, 0.28)");
      }
      drawRibbon(
        t,
        0.64,
        height * 0.08,
        height * 0.05,
        height * 0.2,
        0.4,
        backGrad,
        isDark ? "rgba(255, 200, 130, 0.35)" : "rgba(255, 255, 255, 0.55)",
        1.5
      );

      // Front glossy glass ribbon
      const frontGrad = ctx.createLinearGradient(0, height * 0.5, width, height * 0.85);
      if (isDark) {
        frontGrad.addColorStop(0, "rgba(165, 74, 28, 0.36)");
        frontGrad.addColorStop(0.45, "rgba(242, 160, 74, 0.52)");
        frontGrad.addColorStop(0.75, "rgba(255, 196, 118, 0.42)");
        frontGrad.addColorStop(1, "rgba(190, 88, 36, 0.34)");
      } else {
        frontGrad.addColorStop(0, "rgba(255, 225, 175, 0.35)");
        frontGrad.addColorStop(0.5, "rgba(255, 250, 235, 0.55)");
        frontGrad.addColorStop(1, "rgba(255, 236, 188, 0.38)");
      }
      drawRibbon(
        t,
        0.67,
        height * 0.095,
        height * 0.04,
        height * 0.13,
        1.8,
        frontGrad,
        isDark ? "rgba(255, 224, 175, 0.65)" : "rgba(255, 255, 255, 0.82)",
        2
      );

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}

export function CoverGate({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useSettings();
  const isDark = resolvedTheme === "dark";

  const [entered, setEntered] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem(COVER_SESSION_KEY) === "1";
  });
  const [exiting, setExiting] = useState(false);

  function handleEnter() {
    if (exiting) return;
    setExiting(true);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(COVER_SESSION_KEY, "1");
    }
    window.setTimeout(() => {
      setEntered(true);
    }, 650);
  }

  return (
    <>
      {!entered && (
        <section
          aria-label="BriefReady Cover"
          className={`fixed inset-x-0 top-14 bottom-0 z-30 flex flex-col items-center justify-center overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            exiting ? "pointer-events-none scale-[1.03] opacity-0" : "scale-100 opacity-100"
          }`}
          style={{
            background: isDark
              ? "radial-gradient(circle at 50% 35%, #1A1613 0%, #0D0C0B 68%, #080706 100%)"
              : "linear-gradient(180deg, #FF550E 0%, #FF7724 44%, #FFD97A 82%, #FFF3C4 100%)",
          }}
        >
          <CoverWaveCanvas isDark={isDark} />

          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <h1
              className="text-[clamp(3.2rem,8.5vw,6.25rem)] leading-[1.02] font-semibold tracking-[-0.03em] text-white select-none"
              style={{
                textShadow: isDark
                  ? "0 8px 32px rgba(0, 0, 0, 0.45)"
                  : "0 6px 28px rgba(180, 62, 12, 0.22)",
              }}
            >
              BriefReady
            </h1>

            <button
              type="button"
              onClick={handleEnter}
              className="group mt-7 inline-flex cursor-pointer items-center gap-2.5 rounded-full px-7 py-3 text-[16px] font-medium text-white backdrop-blur-md transition-all duration-300 ease-out hover:scale-[1.04] active:scale-[0.98]"
              style={{
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.10)"
                  : "rgba(255, 255, 255, 0.22)",
                border: isDark
                  ? "1px solid rgba(255, 255, 255, 0.22)"
                  : "1px solid rgba(255, 255, 255, 0.48)",
                boxShadow: isDark
                  ? "0 10px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.18)"
                  : "0 10px 28px rgba(190, 72, 16, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.45)",
              }}
            >
              <span>Unpack a Brief</span>
              <ArrowRight
                size={17}
                strokeWidth={1.75}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </button>
          </div>
        </section>
      )}

      {children}
    </>
  );
}
