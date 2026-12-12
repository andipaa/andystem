"use client";

import { freqToCents } from "@/lib/pitch";

interface Props {
  detected: number | null;
  targetFreq: number;
  targetName: string;
  isListening: boolean;
}

const SEGS = 21;
const MID = 10;

/* Layar status: frekuensi presisi + cents + bar segmen saat ada sinyal. */
export default function StageDisplay({
  detected,
  targetFreq,
  targetName,
  isListening,
}: Props) {
  const hasSignal = isListening && detected !== null && detected > 0;
  const cents = hasSignal ? freqToCents(detected!, targetFreq) : 0;
  const clamped = Math.max(-50, Math.min(50, cents));
  const lit = Math.round((Math.abs(clamped) / 50) * MID);
  const segColor =
    Math.abs(clamped) <= 5
      ? "#0d946e"
      : Math.abs(clamped) <= 25
        ? "#d97706"
        : "#e11d48";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#dfe7e2] bg-white/80 shadow-[0_4px_18px_rgba(20,30,26,.06)]">
      {/* Baris status */}
      <div className="flex items-center justify-between border-b border-[#e4ebe7] px-3 py-2 font-mono text-[11px] font-bold tracking-widest">
        <span className="flex items-center gap-1.5 text-[#64736c]">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              isListening ? "anim-livedot bg-red-500" : "bg-[#cbd5d0]"
            }`}
            style={
              isListening
                ? { boxShadow: "0 0 8px 2px rgba(239,68,68,.8)" }
                : undefined
            }
          />
          {isListening ? (
            <span className="text-red-600">● LIVE</span>
          ) : (
            <span className="text-[#94a39b]">STANDBY</span>
          )}
        </span>
        <span className="rounded-full bg-[#d1fae5] px-2.5 py-0.5 text-[#065f46]">
          TARGET {targetName}
        </span>
      </div>

      {/* Layar utama */}
      {hasSignal ? (
        <div className="relative px-4 py-3 text-center">
          <div
            className="font-display text-6xl font-extrabold tabular-nums text-[#141e1a]"
          >
            {detected!.toFixed(1)}
            <span className="font-mono text-lg text-[#64736c]"> Hz</span>
          </div>
          <div
            className="mt-1 font-mono text-2xl font-bold tabular-nums"
            style={{ color: segColor }}
          >
            {clamped >= 0 ? "+" : ""}
            {clamped.toFixed(0)}¢
          </div>
          {/* Bar segmen LED */}
          <div className="mx-auto mt-2 flex max-w-xs justify-center gap-[3px]">
            {Array.from({ length: SEGS }).map((_, i) => {
              const on =
                clamped === 0
                  ? i === MID
                  : clamped < 0
                    ? i < MID && MID - i <= lit
                    : i > MID && i - MID <= lit;
              return (
                <span
                  key={i}
                  className="h-4 w-2 rounded-[2px]"
                  style={{
                    background: on ? segColor : "#e4ebe7",
                  }}
                />
              );
            })}
          </div>
        </div>
      ) : (
        <div className="relative px-4 py-3 text-center font-mono text-sm font-bold tracking-widest text-[#94a39b]">
          Petik senar untuk mulai
        </div>
      )}

    </div>
  );
}
