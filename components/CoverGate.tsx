"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useSettings } from "@/lib/settings";

export const COVER_SESSION_KEY = "briefready_cover_entered_v1";
export const COVER_STATE_EVENT = "briefready:cover-state";
export const SHOW_COVER_EVENT = "briefready:show-cover";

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

    function drawRibbon(options: {
      t: number;
      baseYRatio: number;
      amp1: number;
      amp2: number;
      freq1: number;
      freq2: number;
      thickness: number;
      phaseOffset: number;
      fillStyle: CanvasGradient | string;
      topHighlight: string;
      bottomHighlight?: string;
      lineWidth: number;
      glowColor?: string;
      glowBlur?: number;
    }) {
      if (!ctx) return;
      const {
        t,
        baseYRatio,
        amp1,
        amp2,
        freq1,
        freq2,
        thickness,
        phaseOffset,
        fillStyle,
        topHighlight,
        bottomHighlight,
        lineWidth,
        glowColor,
        glowBlur = 0,
      } = options;

      const steps = 72;
      const py = pointerRef.current.active ? (pointerRef.current.y - 0.6) * 20 : 0;

      const topPts: Array<{ x: number; y: number }> = [];
      const botPts: Array<{ x: number; y: number }> = [];

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * width;
        const wave1 = Math.sin(u * Math.PI * freq1 + t * 0.45 + phaseOffset) * amp1;
        const wave2 = Math.cos(u * Math.PI * freq2 - t * 0.32 + phaseOffset * 0.6) * amp2;
        const pointerPull = Math.exp(-Math.pow((u - pointerRef.current.x) * 3.0, 2)) * py;

        const centerY = height * baseYRatio + wave1 + wave2 + pointerPull;
        const localThick =
          thickness *
          (0.62 + 0.48 * Math.sin(u * Math.PI * 1.5 + t * 0.35 + phaseOffset * 0.8));

        topPts.push({ x, y: centerY - localThick * 0.5 });
        botPts.push({ x, y: centerY + localThick * 0.5 });
      }

      ctx.save();
      if (glowColor && glowBlur > 0) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = glowBlur;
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
      ctx.restore();

      // Glossy top specular edge with bloom
      ctx.save();
      if (glowColor && glowBlur > 0) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = glowBlur * 0.7;
      }
      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) {
        const prev = topPts[i - 1];
        const curr = topPts[i];
        ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
      }
      ctx.strokeStyle = topHighlight;
      ctx.lineWidth = lineWidth;
      ctx.stroke();

      if (bottomHighlight) {
        ctx.beginPath();
        ctx.moveTo(botPts[0].x, botPts[0].y);
        for (let i = 1; i < botPts.length; i++) {
          const prev = botPts[i - 1];
          const curr = botPts[i];
          ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
        }
        ctx.strokeStyle = bottomHighlight;
        ctx.lineWidth = Math.max(1, lineWidth * 0.75);
        ctx.stroke();
      }
      ctx.restore();
    }

    function render(now: number) {
      if (!ctx) return;
      const t = reducedMotion ? 0.8 : (now - start) * 0.001;
      ctx.clearRect(0, 0, width, height);

      if (isDark) {
        // Wide luminous amber/copper aura behind the dark mode swirls
        const leftGlow = ctx.createRadialGradient(
          width * 0.18,
          height * 0.62,
          width * 0.02,
          width * 0.18,
          height * 0.62,
          width * 0.45
        );
        leftGlow.addColorStop(0, "rgba(210, 95, 28, 0.28)");
        leftGlow.addColorStop(0.5, "rgba(155, 62, 16, 0.12)");
        leftGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = leftGlow;
        ctx.fillRect(0, 0, width, height);

        const rightGlow = ctx.createRadialGradient(
          width * 0.62,
          height * 0.72,
          width * 0.03,
          width * 0.62,
          height * 0.72,
          width * 0.58
        );
        rightGlow.addColorStop(0, "rgba(245, 148, 52, 0.34)");
        rightGlow.addColorStop(0.45, "rgba(204, 96, 28, 0.16)");
        rightGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = rightGlow;
        ctx.fillRect(0, 0, width, height);

        // Back sweeping luminous fold
        const backGrad = ctx.createLinearGradient(0, height * 0.45, width, height * 0.85);
        backGrad.addColorStop(0, "rgba(168, 66, 20, 0.32)");
        backGrad.addColorStop(0.45, "rgba(224, 118, 38, 0.44)");
        backGrad.addColorStop(0.8, "rgba(248, 164, 68, 0.48)");
        backGrad.addColorStop(1, "rgba(180, 74, 24, 0.34)");
        drawRibbon({
          t,
          baseYRatio: 0.63,
          amp1: height * 0.11,
          amp2: height * 0.05,
          freq1: 1.85,
          freq2: 1.15,
          thickness: height * 0.22,
          phaseOffset: 0.35,
          fillStyle: backGrad,
          topHighlight: "rgba(255, 208, 142, 0.55)",
          bottomHighlight: "rgba(240, 148, 62, 0.28)",
          lineWidth: 1.8,
          glowColor: "rgba(242, 138, 42, 0.65)",
          glowBlur: 32,
        });

        // Intersecting mid-fold for 3D twisted glass look
        const midGrad = ctx.createLinearGradient(0, height * 0.55, width, height * 0.78);
        midGrad.addColorStop(0, "rgba(214, 102, 36, 0.38)");
        midGrad.addColorStop(0.55, "rgba(246, 162, 68, 0.52)");
        midGrad.addColorStop(1, "rgba(198, 86, 28, 0.38)");
        drawRibbon({
          t,
          baseYRatio: 0.66,
          amp1: height * 0.13,
          amp2: height * 0.04,
          freq1: 1.65,
          freq2: 1.4,
          thickness: height * 0.15,
          phaseOffset: 1.9,
          fillStyle: midGrad,
          topHighlight: "rgba(255, 232, 185, 0.8)",
          bottomHighlight: "rgba(255, 192, 118, 0.45)",
          lineWidth: 2.2,
          glowColor: "rgba(255, 162, 64, 0.75)",
          glowBlur: 24,
        });

        // Front bright specular glass ribbon
        const frontGrad = ctx.createLinearGradient(0, height * 0.52, width, height * 0.82);
        frontGrad.addColorStop(0, "rgba(194, 86, 30, 0.28)");
        frontGrad.addColorStop(0.5, "rgba(255, 196, 108, 0.46)");
        frontGrad.addColorStop(0.85, "rgba(255, 218, 146, 0.38)");
        frontGrad.addColorStop(1, "rgba(210, 102, 36, 0.28)");
        drawRibbon({
          t,
          baseYRatio: 0.68,
          amp1: height * 0.095,
          amp2: height * 0.055,
          freq1: 2.05,
          freq2: 1.1,
          thickness: height * 0.09,
          phaseOffset: 2.55,
          fillStyle: frontGrad,
          topHighlight: "rgba(255, 242, 212, 0.88)",
          lineWidth: 2,
          glowColor: "rgba(255, 186, 92, 0.7)",
          glowBlur: 18,
        });
      } else {
        // Light mode soft golden-cream aura & translucent glass ribbons
        const glow = ctx.createRadialGradient(
          width * 0.52,
          height * 0.68,
          width * 0.05,
          width * 0.52,
          height * 0.68,
          width * 0.65
        );
        glow.addColorStop(0, "rgba(255, 245, 210, 0.35)");
        glow.addColorStop(0.6, "rgba(255, 195, 100, 0.12)");
        glow.addColorStop(1, "rgba(255, 140, 40, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        const backGrad = ctx.createLinearGradient(0, height * 0.45, width, height * 0.85);
        backGrad.addColorStop(0, "rgba(255, 235, 195, 0.30)");
        backGrad.addColorStop(0.5, "rgba(255, 248, 225, 0.44)");
        backGrad.addColorStop(1, "rgba(255, 220, 150, 0.28)");
        drawRibbon({
          t,
          baseYRatio: 0.64,
          amp1: height * 0.08,
          amp2: height * 0.05,
          freq1: 2.1,
          freq2: 1.3,
          thickness: height * 0.2,
          phaseOffset: 0.4,
          fillStyle: backGrad,
          topHighlight: "rgba(255, 255, 255, 0.55)",
          lineWidth: 1.5,
        });

        const frontGrad = ctx.createLinearGradient(0, height * 0.5, width, height * 0.85);
        frontGrad.addColorStop(0, "rgba(255, 225, 175, 0.35)");
        frontGrad.addColorStop(0.5, "rgba(255, 250, 235, 0.55)");
        frontGrad.addColorStop(1, "rgba(255, 236, 188, 0.38)");
        drawRibbon({
          t,
          baseYRatio: 0.67,
          amp1: height * 0.095,
          amp2: height * 0.04,
          freq1: 2.1,
          freq2: 1.3,
          thickness: height * 0.13,
          phaseOffset: 1.8,
          fillStyle: frontGrad,
          topHighlight: "rgba(255, 255, 255, 0.82)",
          lineWidth: 2,
        });
      }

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

  // Sync cover visibility with TopNavbar so the header strip matches the cover background
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent(COVER_STATE_EVENT, { detail: { visible: !entered && !exiting } })
    );
    return () => {
      window.dispatchEvent(new CustomEvent(COVER_STATE_EVENT, { detail: { visible: false } }));
    };
  }, [entered, exiting]);

  const handleEnter = useCallback(() => {
    if (exiting || entered) return;
    setExiting(true);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(COVER_SESSION_KEY, "1");
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
    window.setTimeout(() => {
      setEntered(true);
    }, 680);
  }, [entered, exiting]);

  // Allow returning to the cover page via the navbar back arrow
  useEffect(() => {
    if (typeof window === "undefined") return;
    function onShowCover() {
      window.sessionStorage.removeItem(COVER_SESSION_KEY);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      setExiting(false);
      setEntered(false);
    }
    window.addEventListener(SHOW_COVER_EVENT, onShowCover);
    return () => window.removeEventListener(SHOW_COVER_EVENT, onShowCover);
  }, []);

  // Lock background scroll on BOTH <html> and <body> and prevent any minor scroll bleed
  useEffect(() => {
    if (typeof window === "undefined" || entered) return;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

    let touchStartY = 0;

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      if (exiting) return;
      if (e.deltaY > 6) {
        handleEnter();
      }
    }

    function onTouchStart(e: TouchEvent) {
      touchStartY = e.touches[0]?.clientY ?? 0;
    }

    function onTouchMove(e: TouchEvent) {
      e.preventDefault();
      if (exiting) return;
      const currentY = e.touches[0]?.clientY ?? 0;
      if (touchStartY - currentY > 24) {
        handleEnter();
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (exiting) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        handleEnter();
      }
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [entered, exiting, handleEnter]);

  return (
    <>
      {!entered && (
        <section
          aria-label="BriefReady Cover"
          className={`fixed inset-x-0 top-14 bottom-0 z-30 flex origin-center flex-col items-center justify-center overflow-hidden transition-all duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            exiting
              ? "pointer-events-none scale-[0.82] rounded-[28px] opacity-0"
              : "scale-100 rounded-none opacity-100"
          }`}
          style={{
            background: isDark
              ? "radial-gradient(circle at 50% 35%, #161311 0%, #0D0C0B 68%, #080706 100%)"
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

          <button
            type="button"
            onClick={handleEnter}
            className="absolute bottom-7 z-10 inline-flex cursor-pointer flex-col items-center gap-1 text-[12px] font-medium tracking-wide text-white/75 transition-opacity hover:text-white"
            aria-label="Scroll to explore landing page"
          >
            <span>Scroll to explore</span>
            <ChevronDown size={16} strokeWidth={1.75} className="animate-bounce" />
          </button>
        </section>
      )}

      {children}
    </>
  );
}
