"use client";

import type { TunerString } from "@/lib/notes";

interface Props {
  strings: TunerString[];
  selected: number;
  onSelect: (i: number) => void;
  onPreview: (freq: number) => void;
}

/* Headstock realistis di tengah, tombol senar lingkaran di kiri-kanan peg.
   Kiri = separuh senar pertama dibalik (gitar: D A E), kanan = sisanya (G B e).
   Bass/ukulele 4 senar: 2 kiri + 2 kanan. */
export default function StringSelector({ strings, selected, onSelect, onPreview }: Props) {
  const half = Math.ceil(strings.length / 2);
  const left = strings.slice(0, half).map((s, i) => ({ s, i })).reverse();
  const right = strings.slice(half).map((s, j) => ({ s, i: half + j }));

  const btn = ({ s, i }: { s: TunerString; i: number }) => {
    const active = i === selected;
    return (
      <button
        key={s.note + i}
        onClick={() => { onSelect(i); onPreview(s.freq); }}
        aria-label={`Senar ${s.note}, ketuk untuk bunyi dan kunci`}
        aria-pressed={active}
        className={`grid h-16 w-16 shrink-0 place-items-center rounded-full border-2 text-2xl font-bold transition active:scale-95 sm:h-[4.5rem] sm:w-[4.5rem] ${
          active
            ? "border-[#0d946e] bg-[#0d946e] text-white shadow-[0_8px_20px_rgba(13,148,110,.35)]"
            : "border-[#d2dcd7] bg-white text-[#141e1a] shadow-[0_4px_14px_rgba(20,30,26,.08)] hover:border-[#0d946e]"
        }`}
      >
        {s.label}
      </button>
    );
  };

  return (
    <section aria-label="Pilih senar" className="w-full">
      <div className="mx-auto grid max-w-md grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex flex-col items-center justify-around gap-4 self-stretch py-6">{left.map(btn)}</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/headstock.png" alt="Headstock gitar" className="h-[340px] w-auto select-none sm:h-[400px]" draggable={false} />
        <div className="flex flex-col items-center justify-around gap-4 self-stretch py-6">{right.map(btn)}</div>
      </div>
      <p className="mt-1 text-center text-xs text-[#64736c]">Ketuk senar untuk bunyi &amp; kunci target</p>
    </section>
  );
}
