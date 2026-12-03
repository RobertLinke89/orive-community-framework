"use client";

import { cn } from "@/lib/utils";

export type TikkoState = "idle" | "listening" | "thinking" | "happy";

/**
 * Refined organic light-orb signet for Tikko — no cartoon face, calm & editorial.
 * Subtly breathes and shifts luminosity across idle, listening, thinking, and happy states.
 */
export function TikkoAvatar({
  size = 36,
  state = "idle",
  className,
}: {
  size?: number;
  state?: TikkoState;
  className?: string;
}) {
  const isThinking = state === "thinking";
  const isListening = state === "listening";
  const isHappy = state === "happy";

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full select-none",
        className
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Ambient aura */}
      <span
        className={cn(
          "absolute inset-0 rounded-full transition-all duration-700",
          isThinking
            ? "scale-125 animate-pulse bg-[#00CDAC]/25 blur-[6px]"
            : isListening
              ? "scale-115 bg-[#00CDAC]/22 blur-[5px]"
              : isHappy
                ? "scale-125 bg-[#00CDAC]/32 blur-[6px]"
                : "scale-105 bg-[#00CDAC]/14 blur-[4px]"
        )}
      />

      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        className={cn(
          "relative z-10 overflow-visible transition-transform duration-500",
          isListening && "scale-[1.03]",
          isHappy && "scale-[1.06]"
        )}
      >
        <defs>
          <radialGradient id="tikko-core" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="45%" stopColor="#00CDAC" />
            <stop offset="100%" stopColor="#016D77" />
          </radialGradient>
          <linearGradient id="tikko-orbit" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#00CDAC" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        {/* Outer editorial ring */}
        <circle
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke="url(#tikko-orbit)"
          strokeWidth={isThinking ? "2" : "1.25"}
          strokeDasharray={isThinking ? "44 138" : undefined}
          strokeLinecap="round"
          className={isThinking ? "origin-center animate-spin" : undefined}
        />

        {/* Soft luminous orb */}
        <circle
          cx="32"
          cy="32"
          r="23"
          fill="url(#tikko-core)"
          opacity={isThinking ? "0.9" : "1"}
        />

        {/* Inner concentric calm wave */}
        <circle
          cx="32"
          cy="32"
          r="14"
          fill="none"
          stroke="white"
          strokeOpacity={isHappy ? "0.5" : "0.28"}
          strokeWidth="1.2"
        />

        {/* Minimalist organic wing / breath emblem */}
        <path
          d="M22 33.5 C25.5 27.5, 29.5 27.5, 32 32 C34.5 27.5, 38.5 27.5, 42 33.5 C38.5 31.8, 35 32.5, 32 36.2 C29 32.5, 25.5 31.8, 22 33.5 Z"
          fill="white"
          fillOpacity="0.94"
        />
      </svg>
    </span>
  );
}
