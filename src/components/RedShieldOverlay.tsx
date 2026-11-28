"use client";

import { useEffect, useRef } from "react";
import {
  PhoneOff,
  ShieldAlert,
  Users,
  Volume2,
  X,
} from "lucide-react";
import type { CallInterruptPayload } from "@/components/IncomingCallSimulator";
import type { UiLanguage } from "@/types/suraksha";

interface RedShieldOverlayProps {
  interrupt: CallInterruptPayload;
  language: UiLanguage;
  onReplayWarning: () => void;
  onEscalateFamily: () => void;
  onDismiss: () => void;
}

export function RedShieldOverlay({
  interrupt,
  language,
  onReplayWarning,
  onEscalateFamily,
  onDismiss,
}: RedShieldOverlayProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const dismissButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    dismissButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onDismiss();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [onDismiss]);

  const { monitorResult } = interrupt;
  const headline =
    language === "hi"
      ? monitorResult.headlineHi
      : language === "hinglish"
        ? monitorResult.headlineHinglish
        : monitorResult.headlineEn;

  const reason =
    language === "hi"
      ? monitorResult.reasonHi
      : language === "hinglish"
        ? monitorResult.reasonHinglish
        : monitorResult.reasonEn;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="red-shield-headline"
      aria-describedby="red-shield-reason"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#7F1D1D]/95 p-4 sm:p-6"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-2xl rounded-3xl border-4 border-white/90 bg-[#991B1B] p-6 text-white shadow-elevated sm:p-8"
      >
        {/* Top Status Pill */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-[#991B1B]">
            <PhoneOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>CALL PAUSED &amp; BLOCKED</span>
          </span>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close warning overlay"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-white/40 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        {/* Center Shield Icon & Giant Warning */}
        <div className="mt-6 flex flex-col items-center text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-[#991B1B] shadow-elevated">
            <ShieldAlert className="h-14 w-14" aria-hidden="true" />
          </div>

          <h2
            id="red-shield-headline"
            className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl"
          >
            {headline}
          </h2>

          <p
            id="red-shield-reason"
            className="mt-4 max-w-[52ch] text-xl font-bold leading-relaxed text-white/95 sm:text-2xl"
          >
            {reason}
          </p>

          {language !== "en" && (
            <p className="mt-2 max-w-[56ch] text-base text-white/85">
              {monitorResult.reasonEn}
            </p>
          )}
        </div>

        {/* Detected Quote & Triggers */}
        <div className="mt-6 rounded-2xl border border-white/25 bg-black/25 p-4 text-left">
          <p className="text-xs font-bold uppercase tracking-wider text-white/80">
            Intercepted Caller ({interrupt.callerNumber} · {interrupt.callerLabel})
          </p>
          <p className="mt-1.5 text-base font-bold text-white wrap-anywhere">
            &ldquo;{interrupt.transcriptSnippet}&rdquo;
          </p>

          {monitorResult.matchedTriggers.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {monitorResult.matchedTriggers.map((trigger) => (
                <span
                  key={trigger.id}
                  className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white"
                >
                  Flagged: {trigger.evidence}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Large Accessible Senior Actions (>= 58px height, >= 16px gap) */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onReplayWarning}
            className="inline-flex min-h-[60px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border-2 border-white bg-white/15 px-5 py-3 text-lg font-bold text-white transition-colors hover:bg-white/25"
          >
            <Volume2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>दोबारा सुनिए · Replay</span>
          </button>

          <button
            type="button"
            onClick={onEscalateFamily}
            className="inline-flex min-h-[60px] cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-white px-6 py-3 text-lg font-bold text-[#991B1B] shadow-soft transition-colors hover:bg-paper"
          >
            <Users className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>बेटे को अलर्ट भेजें · Alert Beta</span>
          </button>

          <button
            ref={dismissButtonRef}
            type="button"
            onClick={onDismiss}
            className="inline-flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-white/70 bg-black/25 px-6 py-3 text-lg font-bold text-white transition-colors hover:bg-black/40"
          >
            <span>मैंने कॉल काट दी · Safe Dismiss</span>
          </button>
        </div>
      </div>
    </div>
  );
}
