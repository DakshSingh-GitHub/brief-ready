"use client";

import React, { useState } from "react";
import { getInitials, safeExternalUrl } from "@/lib/communityUtils";

export function UserAvatar({
  photoURL,
  name,
  fallback,
  className,
  style,
}: {
  photoURL?: string | null;
  name: string;
  fallback?: string;
  className: string;
  style?: React.CSSProperties;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeUrl = safeExternalUrl(photoURL);
  const showImage = Boolean(safeUrl && failedUrl !== safeUrl);

  if (showImage && safeUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={safeUrl}
        alt={name || fallback || "Member avatar"}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(safeUrl)}
        className={`${className} object-cover`}
        style={style}
      />
    );
  }

  return (
    <span className={className} style={style}>
      {getInitials(name, fallback)}
    </span>
  );
}
