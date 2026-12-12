"use client";

import { useMemo, useState } from "react";
import { useTuner } from "@/hooks/useTuner";
import {
  INSTRUMENTS,
  INSTRUMENT_IDS,
  INSTRUMENT_NAMES,
  type InstrumentId,
} from "@/lib/notes";
import { closestChromatic, correctOctave, snapToStrings } from "@/lib/pitch";
import {
  playChime,
  playReference,
  unlockAudio,
  VOICE_SECONDS,
  type PluckVoice,
} from "@/lib/tone";
import TunerDial from "@/components/TunerDial";
import StringSelector from "@/components/StringSelector";
import AnimatedBackground from "@/components/AnimatedBackground";

export default function Home() {
  const [instrument, setInstrument] = useState<InstrumentId>("guitar");
  const [selected, setSelected] = useState(0);
  const [autoMode, setAutoMode] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const { frequency, live, level, isListening, error, start, stop, pausePreview } =
    useTuner();

  const voice: PluckVoice =
    instrument === "bass"
      ? "bass"
      : instrument === "ukulele"
        ? "ukulele"
        : "guitar";

  const strings = useMemo(
    () => (instrument === "chromatic" ? [] : INSTRUMENTS[instrument].strings),
    [instrument]
  );

  // Tentukan target + frekuensi tampil (sudah koreksi oktaf).
  // Tanpa ini, detektor yang mengunci ke harmonik 2× bikin jarum
  // mentok +50 padahal senar sudah pas.
  const { targetFreq, targetName, activeIndex, displayFreq } = useMemo(() => {
    if (instrument === "chromatic") {
      const c = frequency ? closestChromatic(frequency) : null;
      return {
        targetFreq: c?.targetFreq ?? 440,
        targetName: c?.name ?? "A4",
        activeIndex: -1,
        displayFreq: frequency,
      };
    }
    if (autoMode) {
      if (!frequency) {
        const s = strings[Math.min(selected, strings.length - 1)];
        return {
          targetFreq: s.freq,
          targetName: s.note,
          activeIndex: selected,
          displayFreq: null,
        };
      }
      const snap = snapToStrings(
        frequency,
        strings.map((s) => s.freq)
      )!;
      return {
        targetFreq: strings[snap.index].freq,
        targetName: strings[snap.index].note,
        activeIndex: snap.index,
        displayFreq: snap.freq,
      };
    }
    const s = strings[Math.min(selected, strings.length - 1)];
    return {
      targetFreq: s.freq,
      targetName: s.note,
      activeIndex: selected,
      displayFreq: frequency ? correctOctave(frequency, s.freq) : null,
    };
  }, [instrument, strings, selected, autoMode, frequency]);

  return (
    <main className="min-h-screen text-[#141e1a]">
      <AnimatedBackground />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-4 px-4 pb-8 pt-4 sm:px-6">
        {/* Header satu baris: judul kiri, pill mode tengah, AUTO kanan */}
        <header className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 lg:grid-cols-[1fr_auto_1fr]">
          <div className="min-w-0 justify-self-start">
            <div className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
              <span aria-hidden className="text-2xl leading-none text-[#0d946e]">♪</span>
              <span>guitar<span className="text-[#0d946e]">tuno</span></span>
            </div>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-2xl xl:text-3xl">Tuner gitar online</h1>
            <p className="mt-0.5 text-xs text-[#64736c] sm:text-sm lg:text-xs xl:text-sm">Petik senar dekat mic, ikuti penunjuk sampai pas</p>
          </div>

          {/* Pilih instrumen */}
          <div className="col-span-2 row-start-2 flex justify-center lg:col-span-1 lg:col-start-2 lg:row-start-1">
            <div className="flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-full bg-[#e8eeeb] p-1.5" role="tablist" aria-label="Instrumen">
              {INSTRUMENT_IDS.map((id) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={instrument === id}
                  onClick={() => { setInstrument(id); setSelected(0); }}
                  className={`min-h-11 rounded-full px-4 py-2 text-sm font-bold transition sm:px-5 ${
                    instrument === id ? "bg-[#d1fae5] text-[#065f46] shadow-sm" : "text-[#46554e] hover:text-[#141e1a]"
                  }`}
                >
                  {INSTRUMENT_NAMES[id]}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setAutoMode((v) => !v)}
            aria-pressed={autoMode}
            className="flex min-h-11 shrink-0 items-center gap-2 justify-self-end rounded-full px-2 py-1 text-sm font-bold tracking-wide text-[#141e1a] lg:col-start-3 lg:row-start-1"
          >
            AUTO
            <span className={`relative h-7 w-12 rounded-full transition ${autoMode ? "bg-[#0d946e]" : "bg-[#cbd5d0]"}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${autoMode ? "left-6" : "left-1"}`} />
            </span>
          </button>
        </header>

        {instrument !== "chromatic" ? (
          <StringSelector
            strings={strings}
            selected={autoMode ? activeIndex : selected}
            onSelect={(i) => { setSelected(i); setAutoMode(false); }}
            onPreview={(f) => {
              playReference(f, { voice });
              pausePreview(VOICE_SECONDS[voice] * 1000 + 400);
            }}
          />
        ) : (
          <div className="flex justify-center" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/headstock.png" alt="" className="h-[340px] w-auto select-none sm:h-[400px]" draggable={false} />
          </div>
        )}

        <TunerDial detected={displayFreq} targetFreq={targetFreq} targetName={targetName} soundOn={soundOn} fresh={live && displayFreq !== null} />

        {/* Tombol mic + toggle bunyi ceklis */}
        <div className="mx-auto flex w-full max-w-md items-stretch justify-center gap-2">
          <button
            onClick={() => { unlockAudio(); if (isListening) stop(); else void start(); }}
            className={`h-14 flex-1 rounded-full px-8 py-3.5 text-lg font-extrabold shadow-[0_10px_24px_rgba(13,148,110,.30)] transition active:scale-[.98] ${
              isListening ? "bg-[#e11d48] text-white shadow-[0_10px_24px_rgba(225,29,72,.30)]" : "bg-[#0d946e] text-white hover:bg-[#0b7f5f]"
            }`}
          >
            {isListening ? (
              <span className="inline-flex items-center justify-center gap-2">
                <span className="eq" aria-hidden><span /><span /><span /><span /></span>
                Stop Mic
              </span>
            ) : (
              <span className="inline-flex items-center justify-center gap-2.5">
                <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor" stroke="none"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 19v3"/></svg>
                Tap to tune
              </span>
            )}
          </button>
          <button
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              if (next) { unlockAudio(); playChime(0.4); }
            }}
            title="Bunyi ceklis saat stem pas"
            aria-label="Bunyi ceklis saat stem pas"
            aria-pressed={soundOn}
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-95 ${
              soundOn ? "border-[#0d946e] bg-[#d1fae5] text-[#065f46]" : "border-[#d2dcd7] bg-white text-[#94a39b]"
            }`}
          >
            {soundOn ? (
            <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>
          ) : (
            <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9a6 6 0 0 1 9.5-4.9M18 9c0 5 2 6 2 6H9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/><path d="m3 3 18 18"/></svg>
          )}
          </button>
        </div>

        {error && (
          <div className="mx-auto w-full max-w-md rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-3 text-sm font-semibold text-[#9f1239]">{error}</div>
        )}

        {isListening && (
          <div className="mx-auto w-full max-w-md">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#dce5e0]">
              <div className="h-full rounded-full bg-[#0d946e] transition-all" style={{ width: `${Math.round(level * 100)}%` }} />
            </div>
            {frequency === null && (
              <div className="mt-2 rounded-2xl border border-[#dfe7e2] bg-white/80 p-3 text-center text-xs text-[#46554e]">
                {level > 0.04
                  ? "Terdengar suara tapi nadanya belum kebaca — dekatkan gitar ±10 cm ke mic & petik lebih keras."
                  : "Belum ada suara masuk — besarkan volume mic / dekatkan gitar ke mic lalu petik satu senar."}
              </div>
            )}
          </div>
        )}

        <footer className="mt-auto flex items-center justify-center gap-1.5 pt-4 text-center text-xs font-semibold tracking-wide text-[#94a39b]">
          <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#0d946e]" fill="currentColor"><path d="M9 18.5A2.5 2.5 0 1 1 6.5 16c.54 0 1.04.17 1.45.46V5l11-2v12.5a2.5 2.5 0 1 1-1.45-2.29V6.4L9 8.1v10.4Z"/></svg>
          guitartuno — stem gitar online
        </footer>
      </div>
    </main>
  );
}
