import React from "react";

interface HatsuneLogoProps {
  className?: string;
  showText?: boolean;
}

export function HatsuneLogo({
  className = "",
  showText = true,
}: HatsuneLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          fill="#0B0E14"
          stroke="#0B0E14"
          strokeWidth="1.5"
        />
        <path
          d="M6 16H9.5L12 10L15.2 22L18.5 8L21.5 19.5L23.5 16H26"
          stroke="#00D5F2"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="26" cy="16" r="1.6" fill="#FAF9F6" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-bold tracking-[0.22em] text-[#0B0E14]">
            HATSUNE
          </span>
          <span className="text-[10px] font-mono tracking-wider text-[#475569]">
            SILENT SPEECH LAB
          </span>
        </div>
      )}
    </div>
  );
}
