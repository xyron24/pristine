import type { VerdictLevel } from "@/types/suraksha";

type AudioContextConstructor = typeof AudioContext;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

interface ToneSpec {
  frequency: number;
  startOffsetSec: number;
  durationSec: number;
  gain: number;
  type: OscillatorType;
}

function playToneSequence(tones: ToneSpec[]): void {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;
    let maxEnd = now;

    for (const tone of tones) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.frequency, now + tone.startOffsetSec);

      const startTime = now + tone.startOffsetSec;
      const endTime = startTime + tone.durationSec;
      maxEnd = Math.max(maxEnd, endTime);

      gainNode.gain.setValueAtTime(0.0001, startTime);
      gainNode.gain.exponentialRampToValueAtTime(tone.gain, startTime + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, endTime);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(endTime + 0.01);
    }

    const closeDelayMs = Math.ceil((maxEnd - now + 0.15) * 1000);
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, closeDelayMs);
  } catch {
    void ctx.close().catch(() => undefined);
  }
}

/**
 * Gentle two-note rising chime for SURAKSHIT (Safe) verdicts.
 */
export function playSafeChime(): void {
  playToneSequence([
    { frequency: 523.25, startOffsetSec: 0, durationSec: 0.18, gain: 0.14, type: "sine" },
    { frequency: 659.25, startOffsetSec: 0.15, durationSec: 0.24, gain: 0.16, type: "sine" },
  ]);
}

/**
 * Soft double caution tone for PAKKA_NAHI (Uncertain) verdicts.
 */
export function playCautionTone(): void {
  playToneSequence([
    { frequency: 440, startOffsetSec: 0, durationSec: 0.16, gain: 0.14, type: "triangle" },
    { frequency: 440, startOffsetSec: 0.22, durationSec: 0.18, gain: 0.14, type: "triangle" },
  ]);
}

/**
 * Urgent three-pulse warning alert for DHOKHA (Scam) and scam-call interrupts.
 */
export function playScamAlertTone(): void {
  playToneSequence([
    { frequency: 740, startOffsetSec: 0, durationSec: 0.14, gain: 0.18, type: "sawtooth" },
    { frequency: 587.33, startOffsetSec: 0.18, durationSec: 0.14, gain: 0.18, type: "sawtooth" },
    { frequency: 740, startOffsetSec: 0.36, durationSec: 0.2, gain: 0.2, type: "sawtooth" },
  ]);
}

/**
 * Short tactile chirp when the senior starts speaking.
 */
export function playListenStartCue(): void {
  playToneSequence([
    { frequency: 493.88, startOffsetSec: 0, durationSec: 0.1, gain: 0.12, type: "sine" },
  ]);
}

/**
 * Soft descending cue when listening stops.
 */
export function playListenStopCue(): void {
  playToneSequence([
    { frequency: 392, startOffsetSec: 0, durationSec: 0.1, gain: 0.1, type: "sine" },
  ]);
}

export function playVerdictSound(verdict: VerdictLevel): void {
  if (verdict === "DHOKHA") {
    playScamAlertTone();
    return;
  }
  if (verdict === "PAKKA_NAHI") {
    playCautionTone();
    return;
  }
  playSafeChime();
}
