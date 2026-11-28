"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Mic,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Square,
} from "lucide-react";
import {
  SCAM_CALL_SCENARIOS,
  type ScamCallScenario,
} from "@/data/scamCallScenarios";
import {
  evaluateCallTranscript,
  type CallMonitorResult,
} from "@/lib/callMonitor";
import type { UiLanguage } from "@/types/suraksha";

export interface CallInterruptPayload {
  callerLabel: string;
  callerNumber: string;
  transcriptSnippet: string;
  monitorResult: CallMonitorResult;
}

interface IncomingCallSimulatorProps {
  language: UiLanguage;
  onScamInterrupt: (payload: CallInterruptPayload) => void;
}

interface LiveRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: {
    results: { length: number; [idx: number]: { 0: { transcript: string } } };
  }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type LiveRecognitionCtor = new () => LiveRecognitionLike;

export function IncomingCallSimulator({
  language,
  onScamInterrupt,
}: IncomingCallSimulatorProps) {
  const [selectedId, setSelectedId] = useState<string>(SCAM_CALL_SCENARIOS[0].id);
  const [shieldEnabled, setShieldEnabled] = useState(true);
  const [callState, setCallState] = useState<
    "IDLE" | "ACTIVE" | "INTERRUPTED" | "ENDED"
  >("IDLE");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveMicMode, setLiveMicMode] = useState(false);
  const [liveMicTranscript, setLiveMicTranscript] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [monitor, setMonitor] = useState<CallMonitorResult>(() =>
    evaluateCallTranscript("")
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const recognitionRef = useRef<LiveRecognitionLike | null>(null);
  const interruptedRef = useRef(false);

  const scenario: ScamCallScenario =
    SCAM_CALL_SCENARIOS.find((s) => s.id === selectedId) ??
    SCAM_CALL_SCENARIOS[0];

  const stopAllMedia = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
    }
    setLiveMicMode(false);
  }, []);

  useEffect(() => {
    return () => stopAllMedia();
  }, [stopAllMedia]);

  const visibleSegments = scenario.segments.filter(
    (seg) => elapsedSec >= seg.atSec
  );

  const rollingText = liveMicMode
    ? liveMicTranscript
    : visibleSegments.map((s) => `${s.textHinglish} ${s.textHi}`).join(" ");

  // Evaluate rolling transcript in real time whenever text updates during an active call
  useEffect(() => {
    if (callState !== "ACTIVE") {
      return;
    }
    const result = evaluateCallTranscript(rollingText);
    setMonitor(result);

    if (
      shieldEnabled &&
      !interruptedRef.current &&
      result.status === "INTERRUPT_NOW"
    ) {
      interruptedRef.current = true;
      stopAllMedia();
      setCallState("INTERRUPTED");

      const displaySnippet = liveMicMode
        ? liveMicTranscript
        : visibleSegments
            .map((s) =>
              language === "hi"
                ? s.textHi
                : language === "hinglish"
                  ? s.textHinglish
                  : s.textEn
            )
            .join(" ");

      onScamInterrupt({
        callerLabel: liveMicMode ? "Live Mic Scammer Test" : scenario.callerLabel,
        callerNumber: liveMicMode ? "Live Microphone" : scenario.callerNumber,
        transcriptSnippet: displaySnippet,
        monitorResult: result,
      });
    }
  }, [
    callState,
    language,
    liveMicMode,
    liveMicTranscript,
    onScamInterrupt,
    rollingText,
    scenario.callerLabel,
    scenario.callerNumber,
    shieldEnabled,
    stopAllMedia,
    visibleSegments,
  ]);

  const startSimulatedCall = () => {
    stopAllMedia();
    interruptedRef.current = false;
    setElapsedSec(0);
    setLiveMicTranscript("");
    setMonitor(evaluateCallTranscript(""));
    setCallState("ACTIVE");

    const audio = new Audio(scenario.audioUrl);
    audioRef.current = audio;
    void audio.play().catch(() => {
      // Even if browser blocks audio playback, timer drives live transcript smoothly
    });

    const startedAt = Date.now();
    timerRef.current = window.setInterval(() => {
      const audioTime =
        audioRef.current && !audioRef.current.paused
          ? audioRef.current.currentTime
          : (Date.now() - startedAt) / 1000;

      setElapsedSec(audioTime);

      if (audioTime >= scenario.durationSec + 0.5) {
        stopAllMedia();
        setCallState("ENDED");
      }
    }, 250);
  };

  const startLiveScammerMic = () => {
    setMicError(null);
    const win = window as unknown as {
      SpeechRecognition?: LiveRecognitionCtor;
      webkitSpeechRecognition?: LiveRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setMicError(
        "Live mic requires Google Chrome on http://localhost:3000. Use 'Simulate Incoming Call' above in this browser."
      );
      return;
    }
    if (!window.isSecureContext) {
      setMicError("Open http://localhost:3000 (not 0.0.0.0) to use the microphone.");
      return;
    }

    stopAllMedia();
    interruptedRef.current = false;
    setElapsedSec(0);
    setLiveMicTranscript("");
    setMonitor(evaluateCallTranscript(""));
    setLiveMicMode(true);
    setCallState("ACTIVE");

    const rec = new Ctor();
    rec.lang = "hi-IN";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let combined = "";
      for (let i = 0; i < event.results.length; i += 1) {
        combined += `${event.results[i][0]?.transcript ?? ""} `;
      }
      setLiveMicTranscript(combined.trim());
    };
    rec.onerror = () => {
      setLiveMicMode(false);
      setCallState("ENDED");
    };
    rec.onend = () => {
      setLiveMicMode(false);
      if (!interruptedRef.current) {
        setCallState("ENDED");
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setLiveMicMode(false);
      setCallState("IDLE");
    }
  };

  const endCall = () => {
    stopAllMedia();
    setCallState("ENDED");
  };

  const formatTimer = (sec: number) => {
    const whole = Math.max(0, Math.floor(sec));
    const mins = String(Math.floor(whole / 60)).padStart(2, "0");
    const secs = String(whole % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  return (
    <div className="space-y-4">
      {/* Scenario Selector */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
          Choose Incoming Call Demo
        </p>
        <div className="space-y-2">
          {SCAM_CALL_SCENARIOS.map((item) => {
            const title =
              language === "hi"
                ? item.titleHi
                : language === "hinglish"
                  ? item.titleHinglish
                  : item.titleEn;
            const active = item.id === scenario.id;

            return (
              <button
                key={item.id}
                type="button"
                disabled={callState === "ACTIVE"}
                onClick={() => {
                  setSelectedId(item.id);
                  setCallState("IDLE");
                  setElapsedSec(0);
                  setMonitor(evaluateCallTranscript(""));
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors disabled:opacity-60 ${
                  active
                    ? "border-2 border-ink bg-paper-card shadow-soft"
                    : "border-paper-border bg-paper-card/80 hover:border-ink-muted"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink wrap-anywhere">
                    {title}
                  </p>
                  <p className="text-xs text-ink-muted wrap-anywhere">
                    {item.callerNumber} · {item.callerLabel}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${
                    item.isScam
                      ? "bg-scam-bg text-scam"
                      : "bg-safe-bg text-safe"
                  }`}
                >
                  {item.isScam ? "Scam" : "Safe"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Shield Toggle & Primary Trigger */}
      <div className="rounded-xl border border-paper-border bg-paper-card p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-ink">
            <ShieldCheck className="h-4 w-4 text-safe" aria-hidden="true" />
            <span>Auto-Interrupt Shield</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={shieldEnabled}
            onClick={() => setShieldEnabled((prev) => !prev)}
            className={`min-h-[38px] cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors ${
              shieldEnabled
                ? "bg-safe text-white"
                : "border border-paper-border bg-paper text-ink"
            }`}
          >
            {shieldEnabled ? "ON (Recommended)" : "OFF"}
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          {callState !== "ACTIVE" ? (
            <>
              <button
                type="button"
                onClick={startSimulatedCall}
                className="inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-scam-action px-4 py-3 text-base font-bold text-white shadow-soft transition-colors hover:bg-scam"
              >
                <PhoneIncoming className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Simulate Incoming Call</span>
              </button>

              <button
                type="button"
                onClick={startLiveScammerMic}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-paper-border bg-paper px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-paper-linen"
              >
                <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Act as Scammer (Live Mic Test)</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={endCall}
              className="inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-ink px-4 py-3 text-base font-bold text-white transition-colors hover:bg-ink-muted"
            >
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>End Simulated Call</span>
            </button>
          )}
        </div>

        {micError && (
          <p role="alert" className="mt-3 text-xs font-bold text-scam">
            {micError}
          </p>
        )}
      </div>

      {/* Live Call Monitor Screen */}
      <div className="rounded-2xl border border-paper-border bg-paper-card p-4 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-border pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                callState === "INTERRUPTED"
                  ? "bg-scam text-white"
                  : callState === "ACTIVE"
                    ? "bg-safe text-white"
                    : "bg-paper-linen text-ink"
              }`}
            >
              {callState === "INTERRUPTED" ? (
                <PhoneOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink wrap-anywhere">
                {liveMicMode ? "Live Mic Scammer Test" : scenario.callerLabel}
              </p>
              <p className="text-xs font-bold text-ink-muted">
                {liveMicMode ? "Speak scam trigger aloud" : scenario.callerNumber}
              </p>
            </div>
          </div>

          <div className="text-right">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold ${
                callState === "INTERRUPTED"
                  ? "bg-scam-bg text-scam"
                  : callState === "ACTIVE"
                    ? "bg-safe-bg text-safe"
                    : "bg-paper-linen text-ink-muted"
              }`}
            >
              {callState === "ACTIVE" && (
                <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
              )}
              {callState}
            </span>
            {!liveMicMode && (
              <p className="mt-0.5 font-mono text-xs font-bold text-ink-muted">
                {formatTimer(elapsedSec)} / {formatTimer(scenario.durationSec)}
              </p>
            )}
          </div>
        </div>

        {/* Real-Time Risk Gauge */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-ink-muted">Live Scam Risk Meter</span>
            <span
              className={
                monitor.riskScore >= 65
                  ? "text-scam"
                  : monitor.riskScore >= 25
                    ? "text-caution"
                    : "text-safe"
              }
            >
              {monitor.riskScore} / 100
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-paper-linen">
            <div
              className={`h-full transition-all duration-300 ${
                monitor.riskScore >= 65
                  ? "bg-scam"
                  : monitor.riskScore >= 25
                    ? "bg-caution"
                    : "bg-safe"
              }`}
              style={{ width: `${Math.max(4, monitor.riskScore)}%` }}
            />
          </div>
        </div>

        {/* Live Scrolling Call Transcript */}
        <div
          aria-live="polite"
          className="mt-3 min-h-[112px] space-y-2 rounded-xl border border-paper-border bg-paper p-3"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Real-Time Call Stream Transcript
          </p>

          {liveMicMode ? (
            <p className="text-sm font-bold text-ink wrap-anywhere">
              {liveMicTranscript ||
                "Speak now as a scammer (for example: 'Hello main CBI se bol raha hoon, aapke Aadhaar par illegal parcel aur Digital Arrest warrant hai...')"}
            </p>
          ) : visibleSegments.length > 0 ? (
            <div className="space-y-1.5">
              {visibleSegments.map((seg) => {
                const line =
                  language === "hi"
                    ? seg.textHi
                    : language === "hinglish"
                      ? seg.textHinglish
                      : seg.textEn;

                return (
                  <p
                    key={seg.atSec}
                    className={`rounded-lg px-2.5 py-1.5 text-sm wrap-anywhere ${
                      seg.isThreatPhrase
                        ? "bg-scam-bg font-bold text-scam"
                        : "text-ink"
                    }`}
                  >
                    {line}
                  </p>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              Press &ldquo;Simulate Incoming Call&rdquo; to hear the phone-line
              scam audio and watch Buzurg Suraksha interrupt mid-sentence.
            </p>
          )}
        </div>

        {/* Post-Call Safe / Blocked Summary Banner */}
        {callState === "INTERRUPTED" && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-scam-border bg-scam-bg px-3 py-2.5 text-xs font-bold text-scam"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Call paused &amp; blocked automatically before money transfer!
            </span>
          </div>
        )}

        {callState === "ENDED" && !scenario.isScam && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-xl border border-safe-border bg-safe-bg px-3 py-2.5 text-xs font-bold text-safe"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Call completed cleanly with zero false-positive interruptions.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
