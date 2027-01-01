"use client";

import React, { useEffect, useRef } from "react";
import { useSettings } from "@/lib/settings";

interface TrailNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface GelRipple {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  age: number;
  maxAge: number;
  strength: number;
}

const TRAIL_COUNT = 12;

export function GelatinCursor() {
  const { resolvedTheme } = useSettings();
  const isDarkRef = useRef(resolvedTheme === "dark");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    isDarkRef.current = resolvedTheme === "dark";
  }, [resolvedTheme]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let running = false;

    const pointer = { x: -999, y: -999, active: false };
    const trail: TrailNode[] = Array.from({ length: TRAIL_COUNT }, () => ({
      x: -999,
      y: -999,
      vx: 0,
      vy: 0,
    }));
    const ripples: GelRipple[] = [];
    let lastSpawnX = -999;
    let lastSpawnY = -999;

    function resize() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function ensureRunning() {
      if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function spawnRipple(x: number, y: number, vx: number, vy: number, strength = 1) {
      const speed = Math.hypot(vx, vy);
      const angle = Math.atan2(vy, vx);
      const stretch = Math.min(1.22, 1 + speed * 0.008);
      ripples.push({
        x,
        y,
        rx: 12 * stretch,
        ry: 12 / Math.sqrt(stretch),
        angle,
        age: 0,
        maxAge: 85,
        strength,
      });
      if (ripples.length > 22) {
        ripples.shift();
      }
    }

    function onPointerMove(e: PointerEvent) {
      const x = e.clientX;
      const y = e.clientY;
      if (!pointer.active) {
        for (const node of trail) {
          node.x = x;
          node.y = y;
          node.vx = 0;
          node.vy = 0;
        }
        lastSpawnX = x;
        lastSpawnY = y;
      }
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      pointer.x = x;
      pointer.y = y;
      pointer.active = true;

      const distSinceSpawn = Math.hypot(x - lastSpawnX, y - lastSpawnY);
      if (distSinceSpawn > 22) {
        spawnRipple(x, y, dx, dy, Math.min(1.15, 0.5 + distSinceSpawn * 0.01));
        lastSpawnX = x;
        lastSpawnY = y;
      }
      ensureRunning();
    }

    function onPointerDown(e: PointerEvent) {
      spawnRipple(e.clientX, e.clientY, 0, 0, 1.3);
      ensureRunning();
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function tick() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const dark = isDarkRef.current;
      let totalEnergy = 0;

      // Smooth high-viscosity spring-damper chain for clear gel wake
      if (pointer.active || trail[0].x > -500) {
        const targetX = pointer.active ? pointer.x : trail[0].x;
        const targetY = pointer.active ? pointer.y : trail[0].y;

        const stiffness = 0.14;
        const damping = 0.74;

        trail[0].vx = (trail[0].vx + (targetX - trail[0].x) * stiffness) * damping;
        trail[0].vy = (trail[0].vy + (targetY - trail[0].y) * stiffness) * damping;
        trail[0].x += trail[0].vx;
        trail[0].y += trail[0].vy;
        totalEnergy += Math.abs(trail[0].vx) + Math.abs(trail[0].vy);

        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          curr.vx = (curr.vx + (prev.x - curr.x) * 0.22) * 0.7;
          curr.vy = (curr.vy + (prev.y - curr.y) * 0.22) * 0.7;
          curr.x += curr.vx;
          curr.y += curr.vy;
          totalEnergy += Math.abs(curr.vx) + Math.abs(curr.vy);
        }

        const headSpeed = Math.hypot(trail[0].vx, trail[0].vy);
        const wakeAlpha = Math.min(0.24, 0.06 + headSpeed * 0.01);

        if (wakeAlpha > 0.015 && pointer.active) {
          for (let i = trail.length - 1; i >= 0; i--) {
            const node = trail[i];
            const ratio = 1 - i / trail.length;
            const radius = 12 + ratio * 18 + Math.min(6, headSpeed * 0.25);
            const grad = ctx.createRadialGradient(
              node.x - radius * 0.25,
              node.y - radius * 0.25,
              radius * 0.05,
              node.x,
              node.y,
              radius
            );
            // Clear transparent gel sheen (neutral white/glass caustics, no color tint)
            if (dark) {
              grad.addColorStop(0, `rgba(255, 255, 255, ${wakeAlpha * ratio * 0.42})`);
              grad.addColorStop(0.6, `rgba(255, 255, 255, ${wakeAlpha * ratio * 0.14})`);
              grad.addColorStop(1, "rgba(255, 255, 255, 0)");
            } else {
              grad.addColorStop(0, `rgba(255, 255, 255, ${wakeAlpha * ratio * 0.55})`);
              grad.addColorStop(0.65, `rgba(255, 255, 255, ${wakeAlpha * ratio * 0.16})`);
              grad.addColorStop(1, "rgba(255, 255, 255, 0)");
            }
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Smooth, non-jittery clear gel ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.age += 1;
        if (r.age >= r.maxAge) {
          ripples.splice(i, 1);
          continue;
        }
        totalEnergy += 1;

        const progress = r.age / r.maxAge;
        const ease = 1 - Math.pow(1 - progress, 2.6);
        const scale = 1 + ease * 3.6 * r.strength;
        const alpha = Math.pow(1 - progress, 2.0) * 0.28 * r.strength;

        const curRx = r.rx * scale;
        const curRy = r.ry * scale;

        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.angle);

        // Soft clear gel body fill
        const bodyGrad = ctx.createRadialGradient(
          -curRx * 0.2,
          -curRy * 0.2,
          curRx * 0.15,
          0,
          0,
          Math.max(curRx, curRy)
        );
        bodyGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        bodyGrad.addColorStop(0.72, `rgba(255, 255, 255, ${alpha * 0.14})`);
        bodyGrad.addColorStop(0.92, `rgba(255, 255, 255, ${alpha * 0.35})`);
        bodyGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, curRx, curRy, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle outer refraction edge (clear glass/gel)
        ctx.strokeStyle = dark
          ? `rgba(255, 255, 255, ${alpha * 0.52})`
          : `rgba(255, 255, 255, ${alpha * 0.72})`;
        ctx.lineWidth = Math.max(0.8, 2.2 * (1 - progress * 0.7));
        ctx.beginPath();
        ctx.ellipse(0, 0, curRx, curRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Delicate shadow/depth rim in light mode for clear gel meniscus
        if (!dark) {
          ctx.strokeStyle = `rgba(0, 0, 0, ${alpha * 0.10})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.ellipse(0.6, 0.8, curRx, curRy, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }

      if (totalEnergy > 0.05 || ripples.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        running = false;
      }
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      aria-hidden="true"
    />
  );
}
