"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  PhoneOff,
  ReceiptIndianRupee,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import type {
  BillPaymentReceipt,
  FamilyAlert,
  UiLanguage,
} from "@/types/suraksha";

interface FamilyAlertLogProps {
  alerts: FamilyAlert[];
  receipts: BillPaymentReceipt[];
  language: UiLanguage;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "Just now";
  }
}

export function FamilyAlertLog({
  alerts,
  receipts,
  language,
}: FamilyAlertLogProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-safe-border bg-safe-bg/70 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Users className="h-5 w-5 shrink-0 text-safe" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold text-safe">
              Rohan (Beta)&apos;s Live Family Alert Feed
            </p>
            <p className="text-xs text-ink-muted">
              Instant bilingual summaries when Dada Ji says &ldquo;Bete ko bhej
              do&rdquo; or blocks a scam call.
            </p>
          </div>
        </div>
      </div>

      {/* Escalated Family Alerts */}
      {alerts.length === 0 ? (
        <div className="rounded-xl border border-paper-border bg-paper-card p-5 text-center">
          <p className="text-base font-bold text-ink">
            {language === "hi"
              ? "अभी कोई परिवार अलर्ट नहीं भेजा गया है"
              : "No family alerts sent yet"}
          </p>
          <p className="mt-1.5 text-sm text-ink-muted">
            Check any Red or Amber message and say &ldquo;Bete ko bhej do&rdquo;
            (or tap Send to Family) to see Rohan&apos;s alert card arrive live.
          </p>
        </div>
      ) : (
        <div className="space-y-3" aria-live="polite">
          {alerts.map((alert) => {
            const isScam = alert.verdict === "DHOKHA";
            return (
              <article
                key={alert.id}
                className={`rounded-xl border p-4 shadow-soft ${
                  isScam
                    ? "border-scam-border bg-paper-card"
                    : "border-caution-border bg-paper-card"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold ${
                      isScam
                        ? "bg-scam text-white"
                        : "bg-caution text-white"
                    }`}
                  >
                    {alert.sourceType === "SCAM_CALL" ? (
                      <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : isScam ? (
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {alert.sourceType === "SCAM_CALL"
                        ? "BLOCKED SCAM CALL"
                        : isScam
                          ? "DHOKHA / SCAM"
                          : "PUCCA NAHI"}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-ink-muted">
                    {formatTime(alert.createdAt)}
                  </span>
                </div>

                <p className="mt-2.5 text-sm font-bold text-ink wrap-anywhere">
                  {language === "hi" ? alert.summaryHi : alert.summaryEn}
                </p>

                <div className="mt-2.5 rounded-lg border border-paper-border bg-paper px-3 py-2">
                  <p className="text-xs font-bold text-ink-muted wrap-anywhere">
                    From: {alert.senderLabel}
                  </p>
                  <p className="mt-1 text-xs text-ink wrap-anywhere">
                    &ldquo;{alert.originalSnippet}&rdquo;
                  </p>
                </div>

                {alert.matchedReasons.length > 0 && (
                  <ul className="mt-2.5 space-y-1 text-xs text-ink-muted">
                    {alert.matchedReasons.slice(0, 3).map((reason, idx) => (
                      <li key={idx} className="wrap-anywhere">
                        • {reason}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-paper-border/70 pt-3">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-safe">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>No OTP / Money Shared</span>
                  </span>

                  <a
                    href={alert.whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-safe-action px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-safe"
                  >
                    <span>Open WhatsApp Share</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Demo Bill Payment Receipts Section */}
      {receipts.length > 0 && (
        <div className="space-y-2.5 border-t border-paper-border pt-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
            <ReceiptIndianRupee className="h-4 w-4 text-safe" aria-hidden="true" />
            <span>Verified Demo Bill Receipts ({receipts.length})</span>
          </div>

          {receipts.map((receipt) => (
            <article
              key={receipt.receiptId}
              className="rounded-xl border border-safe-border bg-paper-card p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-safe">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{receipt.receiptId}</span>
                </span>
                <span className="text-sm font-bold text-safe">
                  ₹{receipt.amountInr.toLocaleString("en-IN")}
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-ink">
                {receipt.billerName}
              </p>
              <p className="text-xs text-ink-muted">
                Consumer {receipt.consumerNumber} · Consent: &ldquo;
                {receipt.consentUtterance}&rdquo;
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
