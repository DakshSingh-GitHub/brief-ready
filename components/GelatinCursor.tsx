"use client";

import React, { useEffect, useRef } from "react";
import { useSettings } from "@/lib/settings";

interface TrailNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface ViscousRipple {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  age: number;
  maxAge: number;
  wobblePhase: number;
  strength: number;
}

const TRAIL_COUNT = 10;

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
    const ripples: ViscousRipple[] = [];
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
      const stretch = Math.min(1.45, 1 + speed * 0.015);
      ripples.push({
        x,
        y,
        rx: 10 * stretch,
        ry: 10 / Math.sqrt(stretch),
        angle,
        age: 0,
        maxAge: 78,
        wobblePhase: Math.random() * Math.PI * 2,
        strength,
      });
      if (ripples.length > 26) {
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
      if (distSinceSpawn > 18) {
        spawnRipple(x, y, dx, dy, Math.min(1.2, 0.55 + distSinceSpawn * 0.012));
        lastSpawnX = x;
        lastSpawnY = y;
      }
      ensureRunning();
    }

    function onPointerDown(e: PointerEvent) {
      spawnRipple(e.clientX, e.clientY, 0, 0, 1.35);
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

      // High-viscosity spring-damper chain (gelatin drag)
      if (pointer.active || trail[0].x > -500) {
        const targetX = pointer.active ? pointer.x : trail[0].x;
        const targetY = pointer.active ? pointer.y : trail[0].y;

        // Heavy damping + gentle spring gives thick gelatinous lag & recoil
        const stiffness = 0.14;
        const damping = 0.72;

        trail[0].vx = (trail[0].vx + (targetX - trail[0].x) * stiffness) * damping;
        trail[0].vy = (trail[0].vy + (targetY - trail[0].y) * stiffness) * damping;
        trail[0].x += trail[0].vx;
        trail[0].y += trail[0].vy;
        totalEnergy += Math.abs(trail[0].vx) + Math.abs(trail[0].vy);

        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          curr.vx = (curr.vx + (prev.x - curr.x) * 0.22) * 0.68;
          curr.vy = (curr.vy + (prev.y - curr.y) * 0.22) * 0.68;
          curr.x += curr.vx;
          curr.y += curr.vy;
          totalEnergy += Math.abs(curr.vx) + Math.abs(curr.vy);
        }

        // Draw thick translucent gelatin wake along the trail
        const headSpeed = Math.hypot(trail[0].vx, trail[0].vy);
        const wakeAlpha = Math.min(0.42, 0.12 + headSpeed * 0.018);

        if (wakeAlpha > 0.02 && pointer.active) {
          for (let i = trail.length - 1; i >= 0; i--) {
            const node = trail[i];
            const ratio = 1 - i / trail.length;
            const radius = 10 + ratio * 16 + Math.min(8, headSpeed * 0.35);
            const grad = ctx.createRadialGradient(
              node.x - radius * 0.2,
              node.y - radius * 0.2,
              radius * 0.1,
              node.x,
              node.y,
              radius
            );
            if (dark) {
              grad.addColorStop(0, `rgba(255, 208, 145, ${wakeAlpha * ratio * 0.55})`);
              grad.addColorStop(0.55, `rgba(218, 118, 44, ${wakeAlpha * ratio * 0.35})`);
              grad.addColorStop(1, "rgba(180, 83, 42, 0)");
            } else {
              grad.addColorStop(0, `rgba(255, 250, 235, ${wakeAlpha * ratio * 0.55})`);
              grad.addColorStop(0.55, `rgba(214, 92, 34, ${wakeAlpha * ratio * 0.26})`);
              grad.addColorStop(1, "rgba(214, 92, 34, 0)");
            }
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw slow-expanding, wobbly viscous gelatin ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.age += 1;
        if (r.age >= r.maxAge) {
          ripples.splice(i, 1);
          continue;
        }
        totalEnergy += 1;

        const progress = r.age / r.maxAge;
        // Viscous ease-out: expands quickly at first then slows down like thick gel
        const ease = 1 - Math.pow(1 - progress, 2.4);
        const scale = 1 + ease * 3.4 * r.strength;
        const alpha = Math.pow(1 - progress, 1.8) * 0.42 * r.strength;

        const curRx = r.rx * scale;
        const curRy = r.ry * scale;

        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.angle);

        // Organic jelly wobble along perimeter
        const pts = 32;
        ctx.beginPath();
        for (let p = 0; p <= pts; p++) {
          const theta = (p / pts) * Math.PI * 2;
          const wobble =
            1 +
            0.06 *
              (1 - progress) *
              Math.sin(theta * 3 + r.wobblePhase + progress * 7.5);
          const px = Math.cos(theta) * curRx * wobble;
          const py = Math.sin(theta) * curRy * wobble;
          if (p === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        // Outer viscous ring
        ctx.strokeStyle = dark
          ? `rgba(245, 162, 78, ${alpha})`
          : `rgba(196, 82, 30, ${alpha * 0.85})`;
        ctx.lineWidth = Math.max(1.2, 4.2 * (1 - progress * 0.65));
        ctx.stroke();

        // Inner glossy specular highlight rim
        ctx.strokeStyle = dark
          ? `rgba(255, 232, 195, ${alpha * 0.55})`
          : `rgba(255, 252, 240, ${alpha * 0.75})`;
        ctx.lineWidth = Math.max(0.6, 1.6 * (1 - progress));
        ctx.stroke();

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
