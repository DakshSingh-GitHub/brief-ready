import React from "react";

interface BriefReadyLogoProps {
  size?: number;
  className?: string;
}

/**
 * Universal BriefReady logo mark: warm archival proof sheet with verified
 * left-rule highlight lines and a folded corner.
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
      <rect width="32" height="32" rx="8" fill="#B4532A" />
      {/* Proof sheet with folded top-right corner */}
      <path
        d="M9 7.5C9 6.67157 9.67157 6 10.5 6H18.5L23.5 11V24.5C23.5 25.3284 22.8284 26 22 26H10.5C9.67157 26 9 25.3284 9 24.5V7.5Z"
        fill="#FDFBF7"
      />
      <path d="M18.5 6L23.5 11H19.5C18.9477 11 18.5 10.5523 18.5 10V6Z" fill="#E6D9C7" />
      {/* Verified quote rule + highlight lines */}
      <rect x="12" y="13.5" width="2" height="9" rx="1" fill="#214A2E" />
      <rect x="15.5" y="13.5" width="5.5" height="2" rx="1" fill="#B4532A" />
      <rect x="15.5" y="17.25" width="4.25" height="1.75" rx="0.875" fill="#706659" opacity="0.55" />
      <rect x="15.5" y="20.75" width="5.5" height="1.75" rx="0.875" fill="#214A2E" opacity="0.7" />
    </svg>
  );
}
