"use client";

import {
  CheckCircle2,
  Mic,
  ReceiptIndianRupee,
  ShieldCheck,
  Volume2,
  XCircle,
} from "lucide-react";
import type { ConsentMachineState } from "@/lib/consentMachine";
import type { UiLanguage } from "@/types/suraksha";

interface BillConsentCardProps {
  consentState: ConsentMachineState;
  language: UiLanguage;
  largeText: boolean;
  isSubmitting: boolean;
  onReplayReadback: (text: string) => void;
  onSubmitConsent: (utterance: string) => void;
  onStartVoiceForConsent: () => void;
  onReset: () => void;
}

export function BillConsentCard({
  consentState,
  language,
  largeText,
  isSubmitting,
  onReplayReadback,
  onSubmitConsent,
  onStartVoiceForConsent,
  onReset,
}: BillConsentCardProps) {
  const { phase, session, receipt, cancelReason, lastConsentUtterance } =
    consentState;

  if (phase === "IDLE" || !session) {
    return null;
  }

  const { billDetails } = session;
  const formattedAmount = billDetails.amountInr.toLocaleString("en-IN");
  const bodySize = largeText ? "text-[22px]" : "text-[18px]";

  // PAID state: Verified Demo BBPS/UPI Receipt
  if (phase === "PAID" && receipt) {
    return (
      <section
        role="status"
        aria-live="polite"
        className="overflow-hidden rounded-2xl border-2 border-safe-border bg-safe-bg shadow-soft"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 bg-safe px-5 py-4 text-white sm:px-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 shrink-0" aria-hidden="true" />
            <h2 className="text-2xl font-bold">
              {language === "hi"
                ? "बिल भुगतान सफल (डेमो रसीद)"
                : language === "hinglish"
                  ? "Bill Bhugtan Safal (Demo Receipt)"
                  : "Verified Bill Paid (Demo BBPS Receipt)"}
            </h2>
          </div>
          <span className="rounded-lg bg-white/15 px-3 py-1 text-sm font-bold">
            {receipt.receiptId}
          </span>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-3 rounded-xl border border-safe-border bg-paper-card p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase text-ink-muted">Biller</p>
              <p className="text-lg font-bold text-ink">{receipt.billerName}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-ink-muted">
                Amount Paid
              </p>
              <p className="text-2xl font-bold text-safe">₹{formattedAmount}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-ink-muted">
                Consumer No.
              </p>
              <p className="font-mono text-base font-bold text-ink">
                {receipt.consumerNumber}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-ink-muted">
                Verified Spoken Consent
              </p>
              <p className="text-base font-bold text-safe wrap-anywhere">
                &ldquo;{receipt.consentUtterance}&rdquo;
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() =>
                onReplayReadback(
                  `भुगतान पूरा हुआ। ${receipt.billerName} के ${formattedAmount} रुपये का डेमो बिल भर दिया गया है। रसीद संख्या ${receipt.receiptId} है।`
                )
              }
              className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-xl border border-paper-border bg-paper-card px-5 py-3 text-base font-bold text-ink hover:bg-paper-linen"
            >
              <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>दोबारा सुनिए · Replay Receipt</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-xl bg-ink px-6 py-3 text-base font-bold text-white hover:bg-ink-muted"
            >
              <span>Done</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // CANCELLED state: Safe zero-deduction cancellation
  if (phase === "CANCELLED") {
    return (
      <section
        role="status"
        aria-live="polite"
        className="overflow-hidden rounded-2xl border-2 border-caution-border bg-caution-bg shadow-soft"
      >
        <div className="flex items-center gap-3 bg-caution px-5 py-4 text-white sm:px-6">
          <XCircle className="h-8 w-8 shrink-0" aria-hidden="true" />
          <h2 className="text-2xl font-bold">
            {language === "hi"
              ? "भुगतान सुरक्षित रूप से रोका गया"
              : language === "hinglish"
                ? "Payment Surakshit Tarike Se Roka Gaya"
                : "Payment Cancelled Safely"}
          </h2>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <p className={`font-bold text-ink ${bodySize}`}>
            {language === "hi"
              ? "कोई पैसा नहीं कटा है। जब आप तैयार हों तब दोबारा बिल भर सकते हैं।"
              : language === "hinglish"
                ? "Koi paisa nahi kata hai. Aap jab chahein dobara bill bhar sakte hain."
                : "No money was deducted. You can initiate the bill payment again whenever ready."}
          </p>

          {lastConsentUtterance && (
            <p className="text-base text-ink-muted wrap-anywhere">
              Heard: &ldquo;{lastConsentUtterance}&rdquo; ({cancelReason})
            </p>
          )}

          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-xl bg-ink px-6 py-3 text-base font-bold text-white hover:bg-ink-muted"
            >
              <span>Back to Companion</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // AWAITING_SPOKEN_CONSENT state: Strict Step 2 Gate
  return (
    <section
      role="region"
      aria-labelledby="bill-consent-heading"
      className="overflow-hidden rounded-2xl border-2 border-safe bg-paper-card shadow-elevated"
    >
      {/* Two-Step Gate Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-safe px-5 py-4 text-white sm:px-6">
        <div className="flex items-center gap-3">
          <ReceiptIndianRupee className="h-8 w-8 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/85">
              Strict Two-Step Spoken-Consent Gate · Step 2 of 2
            </p>
            <h2 id="bill-consent-heading" className="font-serif text-2xl font-medium">
              {language === "hi"
                ? "बिल की पुष्टि करें"
                : language === "hinglish"
                  ? "Bill Payment Ki Pushti Karein"
                  : "Confirm Verified Bill Payment"}
            </h2>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1 text-sm font-bold">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          ₹0 Moved Yet
        </span>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {/* Read-Back Details Grid */}
        <div className="grid gap-4 rounded-xl border border-safe-border bg-safe-bg/60 p-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Biller Name
            </p>
            <p className="mt-1 text-xl font-bold text-ink">
              {billDetails.billerName}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Exact Amount
            </p>
            <p className="mt-1 text-3xl font-bold text-safe">
              ₹{formattedAmount}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Consumer Number
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-ink">
              {billDetails.consumerNumber}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Due Date
            </p>
            <p className="mt-1 text-lg font-bold text-ink">
              {billDetails.dueDate}
            </p>
          </div>
        </div>

        {/* Clear Spoken Consent Instruction */}
        <div className="rounded-xl border border-paper-border bg-paper p-4">
          <p className={`font-bold text-ink ${bodySize}`}>
            {language === "hi"
              ? "भरने के लिए बोलिए: “हाँ, पे कर दो”। रोकने के लिए बोलिए: “बाद में”।"
              : language === "hinglish"
                ? "Pay karne ke liye saaf boliye: “Haan, pay kar do”. Rokne ke liye boliye: “Baad mein”."
                : "Say “Haan, pay kar do” or “Yes, pay” to confirm. Saying “Baad mein” or anything unclear cancels safely."}
          </p>

          <div className="mt-3 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onReplayReadback(session.readbackSpokenHi)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-paper-border bg-paper-card px-3.5 py-2 text-sm font-bold text-ink hover:bg-paper-linen"
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>दोबारा बिल सुनिए · Read Aloud</span>
            </button>

            <button
              type="button"
              onClick={onStartVoiceForConsent}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-safe-border bg-safe-bg px-3.5 py-2 text-sm font-bold text-safe hover:bg-paper-card"
            >
              <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Speak Consent Now</span>
            </button>
          </div>
        </div>

        {/* Widely Separated Tactile Buttons (>= 60px tall, >= 20px gap for shaky fingers) */}
        <div className="flex flex-wrap items-center justify-between gap-5 pt-1">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onSubmitConsent("Baad mein, abhi ruko")}
            className="inline-flex min-h-[62px] min-w-[200px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl border-2 border-scam-border bg-scam-bg px-6 py-3 text-lg font-bold text-scam transition-colors hover:bg-paper-linen disabled:opacity-60"
          >
            <XCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>नहीं, बाद में · Cancel</span>
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onSubmitConsent("Haan, pay kar do")}
            className="inline-flex min-h-[62px] min-w-[220px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-safe-action px-6 py-3 text-lg font-bold text-white shadow-soft transition-colors hover:bg-safe disabled:opacity-60"
          >
            <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>हाँ, Pay कर दो · Yes, Pay</span>
          </button>
        </div>
      </div>
    </section>
  );
}
