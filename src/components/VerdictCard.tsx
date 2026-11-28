"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ReceiptIndianRupee,
  ShieldAlert,
  ShieldCheck,
  Users,
  Volume2,
} from "lucide-react";
import { getUiCopy } from "@/lib/copy";
import type { AnalysisResult, InboxMessage, UiLanguage } from "@/types/suraksha";

interface VerdictCardProps {
  analysis: AnalysisResult;
  matchedMessage: InboxMessage | null;
  language: UiLanguage;
  largeText: boolean;
  ambiguousElectricityNote?: string;
  onReplay: (spokenHindi: string) => void;
  onInitiatePayBill?: () => void;
  onEscalateFamily?: () => void;
  actionFeedback?: string | null;
}

export function VerdictCard({
  analysis,
  matchedMessage,
  language,
  largeText,
  ambiguousElectricityNote,
  onReplay,
  onInitiatePayBill,
  onEscalateFamily,
  actionFeedback,
}: VerdictCardProps) {
  const copy = getUiCopy(language);
  const isScam = analysis.verdict === "DHOKHA";
  const isSafe = analysis.verdict === "SURAKSHIT";

  const headline =
    language === "hi"
      ? analysis.headlineHi
      : language === "hinglish"
        ? analysis.headlineHinglish
        : analysis.headlineEn;

  const explanation =
    language === "hi"
      ? analysis.explanationHi
      : language === "hinglish"
        ? analysis.explanationHinglish
        : analysis.explanationEn;

  const nextStep =
    language === "hi"
      ? analysis.nextStepHi
      : language === "hinglish"
        ? analysis.nextStepHinglish
        : analysis.nextStepEn;

  const containerTone = isScam
    ? "border-scam-border bg-scam-bg"
    : isSafe
      ? "border-safe-border bg-safe-bg"
      : "border-caution-border bg-caution-bg";

  const headerTone = isScam
    ? "bg-scam text-white"
    : isSafe
      ? "bg-safe text-white"
      : "bg-caution text-white";

  const bodyTextSize = largeText ? "text-[24px] leading-[1.6]" : "text-[20px] leading-[1.6]";
  const subTextSize = largeText ? "text-[18px] leading-[1.55]" : "text-[16px] leading-[1.55]";

  return (
    <section
      role={isScam ? "alert" : "status"}
      aria-live={isScam ? "assertive" : "polite"}
      className={`overflow-hidden rounded-2xl border-2 shadow-soft transition-colors ${containerTone}`}
    >
      {/* Semantic Traffic-Light Banner */}
      <div className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6 ${headerTone}`}>
        <div className="flex min-w-0 items-center gap-3">
          {isScam ? (
            <ShieldAlert className="h-8 w-8 shrink-0" aria-hidden="true" />
          ) : isSafe ? (
            <CheckCircle2 className="h-8 w-8 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-8 w-8 shrink-0" aria-hidden="true" />
          )}
          <h2 className="min-w-0 wrap-anywhere font-serif text-2xl font-medium tracking-tight sm:text-[30px]">
            {headline}
          </h2>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1 text-sm font-bold tracking-wide">
          {analysis.verdict === "DHOKHA"
            ? "RED · DHOKHA"
            : analysis.verdict === "SURAKSHIT"
              ? "GREEN · SURAKSHIT"
              : "AMBER · PAKKA NAHI"}
        </span>
      </div>

      {/* Main Content */}
      <div className="space-y-5 p-5 sm:p-6">
        {matchedMessage && (
          <div className="rounded-xl border border-paper-border bg-paper-card/90 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-ink-muted">
              <span className="wrap-anywhere">
                {matchedMessage.channel} · {matchedMessage.senderHeader}
              </span>
              <span>{matchedMessage.receivedAt}</span>
            </div>
            <p className="mt-1.5 wrap-anywhere text-base text-ink">
              {matchedMessage.body}
            </p>
          </div>
        )}

        <div className="space-y-2.5">
          <p className={`max-w-[65ch] font-bold text-ink wrap-anywhere ${bodyTextSize}`}>
            {explanation}
          </p>

          {/* Always keep concise English judge caption visible when UI is in Hindi */}
          {language !== "en" && (
            <p className={`max-w-[65ch] text-ink-muted wrap-anywhere ${subTextSize}`}>
              {analysis.explanationEn}
            </p>
          )}
        </div>

        {/* Next Step Box */}
        <div className="rounded-xl border border-paper-border bg-paper-card p-4">
          <p className="text-sm font-bold uppercase tracking-wider text-ink-muted">
            {copy.nextStepTitle}
          </p>
          <p className={`mt-1 font-bold text-ink wrap-anywhere ${subTextSize}`}>
            {nextStep}
          </p>
        </div>

        {/* Bill Summary Preview (Strictly ONLY on verified SURAKSHIT bills) */}
        {analysis.canPayBill && analysis.billDetails && (
          <div className="rounded-xl border border-safe-border bg-paper-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-safe">
                  {analysis.billDetails.paymentChannelNote}
                </p>
                <p className="mt-1 text-xl font-bold text-ink">
                  {analysis.billDetails.billerName}
                </p>
                <p className="text-base text-ink-muted">
                  Consumer No. {analysis.billDetails.consumerNumber} · Due{" "}
                  {analysis.billDetails.dueDate}
                </p>
              </div>
              <div className="rounded-xl bg-safe-bg px-4 py-2 text-right">
                <span className="block text-xs font-bold uppercase text-safe">
                  Verified Amount
                </span>
                <span className="text-2xl font-bold text-safe">
                  ₹{analysis.billDetails.amountInr.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Matched Red Flags */}
        {analysis.redFlags.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-sm font-bold uppercase tracking-wider text-ink-muted">
              {copy.redFlagsTitle} ({analysis.redFlags.length})
            </p>
            <ul className="space-y-2">
              {analysis.redFlags.map((flag) => {
                const label =
                  language === "hi"
                    ? flag.labelHi
                    : language === "hinglish"
                      ? flag.labelHinglish
                      : flag.labelEn;

                return (
                  <li
                    key={flag.id}
                    className="rounded-xl border border-paper-border bg-paper-card px-4 py-3 text-base text-ink"
                  >
                    <p className="font-bold wrap-anywhere">{label}</p>
                    <p className="mt-0.5 text-sm text-ink-muted wrap-anywhere">
                      Matched: <code className="font-bold text-ink">{flag.evidence}</code>
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {ambiguousElectricityNote && (
          <div className="rounded-xl border border-caution-border bg-paper-card px-4 py-3 text-base text-ink-muted">
            {ambiguousElectricityNote}
          </div>
        )}

        {actionFeedback && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-paper-border bg-paper-card px-4 py-3 text-base font-bold text-ink"
          >
            {actionFeedback}
          </div>
        )}

        {/* High-Contrast Tactile Action Row (>= 56px height, >= 16px gap) */}
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            onClick={() => onReplay(analysis.spokenHindi)}
            className="inline-flex min-h-[58px] cursor-pointer items-center justify-center gap-2.5 rounded-full border border-paper-border bg-paper-card px-6 py-3 text-lg font-semibold text-ink shadow-soft transition-colors hover:bg-paper-linen"
          >
            <Volume2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>{copy.replayAudio}</span>
          </button>

          {analysis.canPayBill && onInitiatePayBill && (
            <button
              type="button"
              onClick={onInitiatePayBill}
              className="inline-flex min-h-[58px] cursor-pointer items-center justify-center gap-2.5 rounded-full bg-safe-action px-7 py-3 text-lg font-semibold text-white shadow-soft transition-colors hover:bg-safe"
            >
              <ReceiptIndianRupee className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span>{copy.payBillCta}</span>
            </button>
          )}

          {analysis.canEscalateFamily && onEscalateFamily && (
            <button
              type="button"
              onClick={onEscalateFamily}
              className="inline-flex min-h-[58px] cursor-pointer items-center justify-center gap-2.5 rounded-full bg-cobalt px-7 py-3 text-lg font-semibold text-paper shadow-soft transition-colors hover:bg-cobalt-hover"
            >
              <Users className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span>{copy.escalateFamilyCta}</span>
            </button>
          )}
        </div>

        {/* Engine provenance footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-paper-border/80 pt-3 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            {analysis.engineUsed === "live-llm"
              ? copy.liveLlmModeBadge
              : copy.offlineModeBadge}
          </span>
          {analysis.safetyLockApplied && (
            <span className="font-bold text-scam">
              Deterministic Safety Lock Enforced
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
