import React from "react";

export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7"
        fill="var(--accent-soft)"
        stroke="var(--accent)"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <path
        d="M14 5.8L15.85 11.45L21.5 13.3L15.85 15.15L14 20.8L12.15 15.15L6.5 13.3L12.15 11.45L14 5.8Z"
        fill="var(--accent)"
      />
      <circle cx="20.2" cy="7.8" r="1.35" fill="var(--accent)" opacity="0.75" />
    </svg>
  );
}
