"use client";

/**
 * useHoverSound — oyun arayüzü hissi veren kısa sentez sesler.
 * - Tek paylaşılan AudioContext (ilk kullanıcı etkileşiminde resume edilir)
 * - Web Audio: triangle osc + gain zarfı (attack ~5ms, üstel sönüm) + 2000Hz lowpass
 * - Hover 60–90ms / tık: bir oktav altı, 120ms
 * - Eleman başına 120ms throttle; yalnızca (hover:hover) ve (pointer:fine) cihazlarda
 * - Tercih localStorage'da; varsayılan AÇIK, prefers-reduced-motion'da KAPALI
 */
import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "fp_monitor_sound";
const PEAK_GAIN = 0.06;

let sharedCtx: AudioContext | null = null;
let unlockAttached = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!sharedCtx) sharedCtx = new AC();
  return sharedCtx;
}

/** Otomatik oynatma kilidi: ilk gerçek kullanıcı etkileşiminde context'i aç. */
function attachUnlock() {
  if (unlockAttached || typeof window === "undefined") return;
  unlockAttached = true;
  const unlock = () => {
    const ctx = getCtx();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
}

function synth(freq: number, durationSec: number, opts: { detune?: number; lowpass?: number } = {}) {
  const ctx = getCtx();
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = freq;
  if (opts.detune) osc.detune.value = opts.detune;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = opts.lowpass ?? 2000;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(PEAK_GAIN, t + 0.005); // ~5ms attack
  gain.gain.exponentialRampToValueAtTime(0.0001, t + durationSec); // üstel sönüm

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + durationSec + 0.03);
}

export interface HoverSoundBinding {
  onPointerEnter: (e: React.PointerEvent) => void;
  onFocus: (e: React.FocusEvent) => void;
  onClick: (e: React.MouseEvent) => void;
  tabIndex: number;
}

export function useHoverSound() {
  const [enabled, setEnabled] = useState(true);
  const [ready, setReady] = useState(false);
  const capableRef = useRef(false);
  const lastPlayed = useRef(new WeakMap<EventTarget, number>());

  useEffect(() => {
    // Yalnızca fare/işaretçi olan cihazlar
    capableRef.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stored = localStorage.getItem(STORAGE_KEY);
    setEnabled(stored !== null ? stored === "1" : !reduced);
    setReady(true);
    attachUnlock();
  }, []);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      return next;
    });
  }, []);

  const play = useCallback(
    (target: EventTarget | null, freq: number, durationSec: number, opts?: { detune?: number; lowpass?: number }) => {
      if (!enabled || !capableRef.current) return;
      if (target) {
        const now = performance.now();
        const last = lastPlayed.current.get(target) ?? 0;
        if (now - last < 120) return; // throttle
        lastPlayed.current.set(target, now);
      }
      synth(freq, durationSec, opts);
    },
    [enabled]
  );

  /** Bir karta/slota yayılacak event props'ları üretir. */
  const bind = useCallback(
    (freq: number, opts?: { detune?: number; lowpass?: number }): HoverSoundBinding => ({
      // pointerenter: çocuk elemanlar tetiklemez (mouseover'ın aksine)
      onPointerEnter: (e) => play(e.currentTarget, freq, 0.075, opts),
      onFocus: (e) => play(e.currentTarget, freq, 0.075, opts),
      onClick: (e) => play(null, freq / 2, 0.12, opts), // bir oktav altı
      tabIndex: 0,
    }),
    [play]
  );

  return { enabled, ready, toggle, bind };
}
