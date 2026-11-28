"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  PhoneOff,
  ReceiptIndianRupee,
  ShieldAlert,
  Trash2,
  Volume2,
} from "lucide-react";
import type { UiLanguage, VerdictLevel } from "@/types/suraksha";

export interface SafetyHistoryItem {
  id: string;
  timestamp: string;
  kind: "MESSAGE_CHECK" | "SCAM_CALL" | "BILL_PAID";
  verdict: VerdictLevel;
  title: string;
  snippet: string;
  spokenHindi: string;
}

interface HistoryDrawerProps {
  items: SafetyHistoryItem[];
  language: UiLanguage;
  onReplay: (spokenHindi: string, urgent: boolean) => void;
  onClear: () => void;
}

function formatClock(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "";
  }
}

export function HistoryDrawer({
  items,
  language,
  onReplay,
  onClear,
}: HistoryDrawerProps) {
  const [open, setOpen] = useState(false);

  if (items.length === 0) {
    return null;
  }

  const label =
    language === "hi"
      ? `पिछली सुरक्षा जांच (${items.length})`
      : language === "hinglish"
        ? `Pichhli Suraksha Jaanch (${items.length})`
        : `Recent Safety History (${items.length})`;

  return (
    <section
      aria-label="Recent safety history"
      className="rounded-2xl border border-paper-border bg-paper-card shadow-soft"
    >
      <div className="flex items-center justify-between gap-2 px-5 py-3.5">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-between gap-2 text-left"
        >
          <span className="inline-flex items-center gap-2.5 text-base font-bold text-ink">
            <History className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span>{label}</span>
          </span>
          {open ? (
            <ChevronUp className="h-5 w-5 text-ink-muted" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 text-ink-muted" aria-hidden="true" />
          )}
        </button>

        {open && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear saved history"
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-lg border border-paper-border bg-paper px-3 py-1.5 text-xs font-bold text-ink-muted hover:bg-paper-linen hover:text-ink"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {open && (
        <ul className="space-y-2.5 border-t border-paper-border px-5 py-4">
          {items.map((item) => {
            const isScam = item.verdict === "DHOKHA";
            const isSafe = item.verdict === "SURAKSHIT";

            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-paper-border bg-paper px-4 py-3"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      isScam
                        ? "bg-scam-bg text-scam"
                        : isSafe
                          ? "bg-safe-bg text-safe"
                          : "bg-caution-bg text-caution"
                    }`}
                  >
                    {item.kind === "SCAM_CALL" ? (
                      <PhoneOff className="h-5 w-5" aria-hidden="true" />
                    ) : item.kind === "BILL_PAID" ? (
                      <ReceiptIndianRupee className="h-5 w-5" aria-hidden="true" />
                    ) : isScam ? (
                      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                    ) : isSafe ? (
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink wrap-anywhere">
                      {item.title}
                    </p>
                    <p className="text-xs text-ink-muted wrap-anywhere">
                      {item.snippet} · {formatClock(item.timestamp)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onReplay(item.spokenHindi, isScam)}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-paper-border bg-paper-card px-3.5 py-2 text-sm font-bold text-ink transition-colors hover:bg-paper-linen"
                >
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>सुनिए · Replay</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
