"use client";

import { useState } from "react";
import {
  Cpu,
  Maximize2,
  Mic,
  Minimize2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  WifiOff,
} from "lucide-react";
import { VerdictCard } from "@/components/VerdictCard";
import { getUiCopy } from "@/lib/copy";
import type { RuntimeCapabilities } from "@/lib/env";
import type {
  AnalysisResult,
  InboxMessage,
  UiLanguage,
} from "@/types/suraksha";

interface CompanionPanelProps {
  capabilities: RuntimeCapabilities;
  language: UiLanguage;
  largeText: boolean;
  compact: boolean;
  isListening: boolean;
  isAnalysing: boolean;
  lastTranscript: string;
  analysis: AnalysisResult | null;
  matchedMessage: InboxMessage | null;
  ambiguousElectricityNote?: string;
  actionFeedback: string | null;
  onToggleListen: () => void;
  onSubmitQuery: (utterance: string) => void;
  onReplay: (spokenHindi: string) => void;
  onInitiatePayBill: () => void;
  onEscalateFamily: () => void;
  onMinimizeCompanion?: () => void;
  onExpandCompanion?: () => void;
}

export function CompanionPanel({
  capabilities,
  language,
  largeText,
  compact,
  isListening,
  isAnalysing,
  lastTranscript,
  analysis,
  matchedMessage,
  ambiguousElectricityNote,
  actionFeedback,
  onToggleListen,
  onSubmitQuery,
  onReplay,
  onInitiatePayBill,
  onEscalateFamily,
  onMinimizeCompanion,
  onExpandCompanion,
}: CompanionPanelProps) {
  const copy = getUiCopy(language);
  const [queryText, setQueryText] = useState("");
  const isLiveLlm = capabilities.analysisMode === "live-llm";

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryText.trim();
    if (!trimmed) {
      return;
    }
    onSubmitQuery(trimmed);
    setQueryText("");
  };

  // Mode 3: Slim Left Docked Voice Strip when Test Phone is Expanded
  if (compact) {
    return (
      <aside
        aria-label="Minimized Buzurg Suraksha Voice Dock"
        className="flex h-full flex-col items-center justify-between gap-6 rounded-2xl border border-paper-border bg-paper-card p-5 shadow-soft"
      >
        <div className="flex w-full flex-col items-center gap-4 text-center">
          {onExpandCompanion && (
            <button
              type="button"
              onClick={onExpandCompanion}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-paper-border bg-paper px-3 py-2 text-base font-bold text-ink transition-colors hover:bg-paper-linen"
            >
              <Maximize2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{copy.maximizeLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleListen}
            aria-pressed={isListening}
            aria-label={isListening ? copy.stopLabel : copy.speakLabel}
            className={`mt-2 flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-full text-white shadow-elevated transition-transform active:scale-95 ${
              isListening
                ? "bg-scam-action ring-4 ring-scam-border"
                : "bg-safe-action hover:bg-safe"
            }`}
          >
            {isListening ? (
              <Square className="h-8 w-8 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="h-9 w-9" aria-hidden="true" />
            )}
            <span className="mt-1 text-sm font-bold">
              {isListening ? copy.stopLabel : copy.speakLabel}
            </span>
          </button>

          <p className="text-sm font-bold text-ink-muted">
            {isListening ? copy.listeningHint : copy.speakHint}
          </p>
        </div>

        {/* Last Verdict Summary Pill */}
        <div className="w-full space-y-2 border-t border-paper-border pt-4 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            {copy.lastVerdictLabel}
          </p>
          {analysis ? (
            <div
              className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${
                analysis.verdict === "DHOKHA"
                  ? "border-scam-border bg-scam-bg text-scam"
                  : analysis.verdict === "SURAKSHIT"
                    ? "border-safe-border bg-safe-bg text-safe"
                    : "border-caution-border bg-caution-bg text-caution"
              }`}
            >
              {analysis.verdict === "DHOKHA" && (
                <ShieldAlert className="mx-auto mb-1 h-5 w-5" aria-hidden="true" />
              )}
              {analysis.verdict === "SURAKSHIT" && (
                <ShieldCheck className="mx-auto mb-1 h-5 w-5" aria-hidden="true" />
              )}
              <span className="block wrap-anywhere">
                {language === "hi"
                  ? analysis.headlineHi
                  : language === "hinglish"
                    ? analysis.headlineHinglish
                    : analysis.headlineEn}
              </span>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">{copy.noVerdictYet}</p>
          )}
        </div>
      </aside>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      {/* Main Voice Radio Card */}
      <section className="rounded-2xl border border-paper-border bg-paper-card p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold ${
              isLiveLlm
                ? "border-safe-border bg-safe-bg text-safe"
                : "border-caution-border bg-caution-bg text-caution"
            }`}
          >
            {isLiveLlm ? (
              <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isLiveLlm ? copy.liveLlmModeBadge : copy.offlineModeBadge}
            </span>
          </div>

          {onMinimizeCompanion && (
            <button
              type="button"
              onClick={onMinimizeCompanion}
              className="hidden min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-paper-border bg-paper px-3.5 py-2 text-sm font-bold text-ink transition-colors hover:bg-paper-linen xl:inline-flex"
            >
              <Minimize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.minimizeLabel}</span>
            </button>
          )}
        </div>

        {/* Single Giant 108px Speak / Stop Toggle Button */}
        <div className="mt-7 flex flex-col items-center text-center">
          <button
            type="button"
            onClick={onToggleListen}
            aria-pressed={isListening}
            aria-label={isListening ? copy.stopLabel : copy.speakLabel}
            className={`flex h-[120px] w-[120px] cursor-pointer flex-col items-center justify-center rounded-full text-white shadow-elevated transition-all duration-200 active:scale-95 ${
              isListening
                ? "bg-scam-action ring-8 ring-scam-border/70"
                : "bg-safe-action hover:bg-safe"
            }`}
          >
            {isListening ? (
              <Square className="h-10 w-10 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="h-11 w-11" aria-hidden="true" />
            )}
            <span className="mt-1.5 text-lg font-bold tracking-wide">
              {isListening ? copy.stopLabel : copy.speakLabel}
            </span>
          </button>

          {/* Subtle Acoustic Bars while Listening */}
          {isListening && (
            <div
              aria-hidden="true"
              className="mt-4 flex h-6 items-end justify-center gap-1.5"
            >
              <span className="h-3 w-1.5 animate-pulse rounded-full bg-scam" />
              <span className="h-6 w-1.5 animate-pulse rounded-full bg-scam" />
              <span className="h-4 w-1.5 animate-pulse rounded-full bg-scam" />
              <span className="h-6 w-1.5 animate-pulse rounded-full bg-scam" />
              <span className="h-3 w-1.5 animate-pulse rounded-full bg-scam" />
            </div>
          )}

          <p
            className={`mt-4 max-w-[42ch] font-bold text-ink ${
              largeText ? "text-[22px]" : "text-[18px]"
            }`}
          >
            {isAnalysing
              ? copy.analysingLabel
              : isListening
                ? copy.listeningHint
                : copy.speakHint}
          </p>
        </div>

        {/* Live Transcript Display */}
        {lastTranscript && (
          <div
            aria-live="polite"
            className="mt-6 rounded-xl border border-paper-border bg-paper px-4 py-3.5"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {copy.transcriptLabel}
            </p>
            <p
              className={`mt-1 font-bold text-ink wrap-anywhere ${
                largeText ? "text-[22px]" : "text-[18px]"
              }`}
            >
              &ldquo;{lastTranscript}&rdquo;
            </p>
          </div>
        )}

        {/* Accessible Text/Utterance Input Helper for Silent or Non-Mic Testing */}
        <form onSubmit={handleFormSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="voice-query-input" className="sr-only">
            {copy.testQueryPlaceholder}
          </label>
          <input
            id="voice-query-input"
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={copy.testQueryPlaceholder}
            className="min-h-[56px] min-w-0 flex-1 rounded-xl border border-paper-border bg-paper px-4 text-lg text-ink placeholder:text-ink-muted/80"
          />
          <button
            type="submit"
            disabled={isAnalysing}
            className="inline-flex min-h-[56px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink px-6 text-lg font-bold text-white transition-colors hover:bg-ink-muted disabled:opacity-60"
          >
            <Send className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{copy.testQuerySubmit}</span>
          </button>
        </form>
      </section>

      {/* Active Verdict Card OR Calm Welcome Card */}
      {analysis ? (
        <VerdictCard
          analysis={analysis}
          matchedMessage={matchedMessage}
          language={language}
          largeText={largeText}
          ambiguousElectricityNote={ambiguousElectricityNote}
          onReplay={onReplay}
          onInitiatePayBill={onInitiatePayBill}
          onEscalateFamily={onEscalateFamily}
          actionFeedback={actionFeedback}
        />
      ) : (
        <section className="rounded-2xl border border-paper-border bg-paper-card p-6 shadow-soft sm:p-7">
          <h2
            className={`font-bold text-ink ${
              largeText ? "text-[26px]" : "text-[22px]"
            }`}
          >
            {copy.idlePromptTitle}
          </h2>
          <p
            className={`mt-2 max-w-[60ch] text-ink-muted ${
              largeText ? "text-[22px]" : "text-[18px]"
            }`}
          >
            {copy.idlePromptBody}
          </p>
        </section>
      )}
    </div>
  );
}
