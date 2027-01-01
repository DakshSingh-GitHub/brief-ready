import React from "react";

interface BriefReadyLogoProps {
  size?: number;
  className?: string;
}

/**
 * Universal BriefReady logo mark: burnt-terracotta rounded square with a
 * folded-corner document and green/amber/coral status bars.
 */
export function BriefReadyLogo({ size = 24, className = "" }: BriefReadyLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="br-bg" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C85224" />
          <stop offset="100%" stopColor="#AE3F18" />
        </linearGradient>
        <linearGradient id="br-vbar" x1="12" y1="13" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#148A4B" />
          <stop offset="100%" stopColor="#1AA35B" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="7.5" fill="url(#br-bg)" />
      {/* Folded-corner document */}
      <path
        d="M9.5 6.5C9.5 5.67157 10.1716 5 11 5H18.2L23.5 10.3V25.5C23.5 26.3284 22.8284 27 22 27H11C10.1716 27 9.5 26.3284 9.5 25.5V6.5Z"
        fill="#F8F8F8"
      />
      <path
        d="M18.2 5L23.5 10.3H19.4C18.7373 10.3 18.2 9.76274 18.2 9.1V5Z"
        fill="#E0E0E0"
      />
      {/* Left vertical green bar */}
      <rect x="12" y="13" width="2.4" height="9.8" rx="0.5" fill="url(#br-vbar)" />
      {/* Top green bar */}
      <rect x="15.8" y="13" width="5.4" height="2.2" rx="0.5" fill="#167B44" />
      {/* Middle amber bar */}
      <rect x="15.8" y="16.8" width="4.1" height="2.2" rx="0.5" fill="#F29F1D" />
      {/* Bottom coral-red bar */}
      <rect x="15.8" y="20.6" width="5.4" height="2.2" rx="0.5" fill="#ED4B3D" />
    </svg>
  );
}
