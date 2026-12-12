"use client";

import { useEffect, useRef, useState } from "react";
import { freqToCents, statusFromCents, type TuneStatus } from "@/lib/pitch";
import { playChime } from "@/lib/tone";

interface Props {
  detected: number | null;
  targetFreq: number;
  targetName: string;
  soundOn: boolean;
  /** sinyal segar masuk (false saat bacaan ditahan/hangover) */
  fresh: boolean;
}

const STATUS_STYLE: Record<TuneStatus, { label: string; pill: string }> = {
  pas: { label: "PAS ✓", pill: "bg-[#0d946e] text-white" },
  dekat: { label: "Hampir pas", pill: "bg-[#fef3c7] text-[#92400e]" },
  kendor: { label: "KENDOR — kencengin ↓", pill: "bg-[#ffe4e6] text-[#9f1239]" },
  kencengan: {
    label: "KEKENCENGAN — kendorin ↑",
    pill: "bg-[#d1fae5] text-[#065f46]",
  },
  diam: { label: "Petik senar...", pill: "bg-[#e8eeeb] text-[#64736c]" },
};

export default function TunerDial({
  detected,
  targetFreq,
  targetName,
  soundOn,
  fresh,
}: Props) {
  const hasSignal = detected !== null && detected > 0;
  const cents = hasSignal ? freqToCents(detected!, targetFreq) : 0;
  const clamped = Math.max(-50, Math.min(50, cents));

  // Jarum di-easing via rAF menuju target → gerakan halus, tidak patah-patah.
  // Status ikut dihitung di loop yang sama dengan hysteresis:
  // sekali PAS, tetap PAS sampai nyimpang >9 cents (anti kedip di batas ±5).
  const [disp, setDisp] = useState(0);
  const [status, setStatus] = useState<TuneStatus>("diam");
  const [locked, setLocked] = useState(false);
  const liveRef = useRef({
    cents: 0,
    clamped: 0,
    hasSignal: false,
    fresh: false,
    targetFreq: 0,
    soundOn: true,
  });
  useEffect(() => {
    liveRef.current = { cents, clamped, hasSignal, fresh, targetFreq, soundOn };
  });
  const lockRef = useRef({
    stableMs: 0,
    lastT: 0,
    locked: false,
    target: 0,
  });
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const live = liveRef.current;
      const L = lockRef.current;
      setDisp((d) => {
        const nd = d + (live.clamped - d) * 0.22;
        return Math.abs(nd - live.clamped) < 0.03 ? live.clamped : nd;
      });
      setStatus((prev) => {
        const raw = statusFromCents(live.cents, live.hasSignal);
        if (raw === "pas") return "pas";
        if (prev === "pas" && live.hasSignal && Math.abs(live.cents) <= 9)
          return "pas";
        return raw;
      });
      // Kunci PAS: nada SEGAR bertahan dalam ±8 cents selama 500ms
      // → bunyi ceklis. Nilai tahan (hangover) tidak ikut mengakumulasi.
      // Tetap terkunci selama sisa gema; lepas saat hening, petikan baru
      // yang jauh meleset (>15), atau target diganti.
      if (live.targetFreq !== L.target) {
        L.target = live.targetFreq;
        L.stableMs = 0;
        if (L.locked) {
          L.locked = false;
          setLocked(false);
        }
      }
      const now = performance.now();
      const dt = Math.min(120, now - (L.lastT || now));
      L.lastT = now;
      const dev = Math.abs(live.cents);
      if (!live.fresh) {
        L.stableMs = 0;
        if (L.locked) {
          L.locked = false;
          setLocked(false);
        }
      } else if (dev <= 8) {
        L.stableMs += dt;
        if (!L.locked && L.stableMs >= 500) {
          L.locked = true;
          setLocked(true);
          if (live.soundOn) playChime();
        }
      } else {
        L.stableMs = 0;
        if (L.locked && dev > 15) {
          L.locked = false;
          setLocked(false);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const isPas = status === "pas";
  const pct = 50 + disp; // -50..+50 cents -> 0..100%

  return (
    <section aria-label="Penunjuk nada" className="mx-auto w-full max-w-md text-center">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        <div className="text-7xl font-extrabold leading-none tracking-tight text-[#141e1a] sm:text-8xl">
          {targetName}
        </div>
        <div
          className={`inline-flex min-h-9 min-w-36 items-center justify-center rounded-full px-4 py-1.5 text-sm font-extrabold uppercase tracking-wide ${STATUS_STYLE[status].pill}`}
          role="status"
        >
          {STATUS_STYLE[status].label}
        </div>
      </div>
      <div className="mt-3 font-mono text-sm font-semibold tabular-nums text-[#64736c]">
        target {targetFreq.toFixed(2)} Hz
        {hasSignal && (
          <span className="text-[#141e1a]">
            {" "}→ {detected!.toFixed(1)} Hz ({disp >= 0 ? "+" : ""}
            {disp.toFixed(0)}¢)
          </span>
        )}
      </div>

      {/* Bar cents tipis */}
      <div className="relative mt-6 h-2 w-full rounded-full bg-[#dce5e0]">
        <div className="absolute left-[44%] right-[44%] top-0 h-full rounded-full bg-[#0d946e]/35" />
        <div className="absolute left-1/2 top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-[#141e1a]/50" />
        <div
          className={`absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_3px_10px_rgba(20,30,26,.25)] ${
            isPas ? "bg-[#0d946e]" : Math.abs(disp) <= 25 ? "bg-[#d97706]" : "bg-[#e11d48]"
          }`}
          style={{ left: `${Math.max(0, Math.min(100, pct))}%` }}
        />
      </div>
      <div className="mt-2.5 grid grid-cols-3 font-mono text-[11px] font-semibold tabular-nums text-[#94a39b]">
        <span className="text-left">-50¢ kendor</span>
        <span className="text-center">0</span>
        <span className="text-right">+50¢ kenceng</span>
      </div>

      {locked && (
        <div className="mx-auto mt-3 w-fit animate-pulse rounded-full bg-[#141e1a] px-5 py-1.5 font-mono text-xs font-bold text-[#6ee7b7]">
          ✓ Terkunci — stem sudah pas, abaikan sisa gema
        </div>
      )}
    </section>
  );
}
