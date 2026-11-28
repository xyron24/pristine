"use client";

import { Landmark, Mic, ReceiptIndianRupee, Zap } from "lucide-react";
import type { UiLanguage } from "@/types/suraksha";

interface QuickPromptItem {
  id: string;
  utterance: string;
  labelHi: string;
  labelHinglish: string;
  labelEn: string;
  icon: "zap" | "bank" | "bill";
}

const QUICK_PROMPTS: QuickPromptItem[] = [
  {
    id: "prompt-bijli-scam",
    utterance: "Yeh bijli wala message asli hai kya?",
    labelHi: "बिजली वाला संदेश?",
    labelHinglish: "Bijli wala SMS?",
    labelEn: "Electricity SMS real?",
    icon: "zap",
  },
  {
    id: "prompt-sbi-kyc",
    utterance: "SBI wala SMS dekho, asli hai kya?",
    labelHi: "SBI वाला SMS?",
    labelHinglish: "SBI KYC dekho",
    labelEn: "Check SBI KYC",
    icon: "bank",
  },
  {
    id: "prompt-pay-bill",
    utterance: "Bijli ka bill bhar do",
    labelHi: "बिजली बिल भर दो",
    labelHinglish: "Bijli bill bharo",
    labelEn: "Pay ₹1,420 bill",
    icon: "bill",
  },
];

interface QuickVoiceChipsProps {
  language: UiLanguage;
  disabled: boolean;
  onSelectPrompt: (utterance: string) => void;
}

function PromptIcon({ type }: { type: QuickPromptItem["icon"] }) {
  switch (type) {
    case "zap":
      return <Zap className="h-4 w-4 shrink-0 text-scam" aria-hidden="true" />;
    case "bank":
      return <Landmark className="h-4 w-4 shrink-0 text-cobalt" aria-hidden="true" />;
    case "bill":
      return (
        <ReceiptIndianRupee
          className="h-4 w-4 shrink-0 text-safe"
          aria-hidden="true"
        />
      );
  }
}

export function QuickVoiceChips({
  language,
  disabled,
  onSelectPrompt,
}: QuickVoiceChipsProps) {
  const heading =
    language === "hi"
      ? "1-टैप बोलने के उदाहरण"
      : language === "hinglish"
        ? "1-Tap Spoken Examples"
        : "1-Tap Spoken Prompts";

  return (
    <div className="mt-5 border-t border-paper-border pt-4">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-limeSpark-border bg-limeSpark-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
          <Mic className="h-3 w-3 shrink-0 text-cobalt" aria-hidden="true" />
          <span>{heading}</span>
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {QUICK_PROMPTS.map((item) => {
          const label =
            language === "hi"
              ? item.labelHi
              : language === "hinglish"
                ? item.labelHinglish
                : item.labelEn;

          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPrompt(item.utterance)}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-paper-border bg-paper-linen px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:border-cobalt-border hover:bg-paper-sky disabled:cursor-not-allowed disabled:opacity-60"
            >
              <PromptIcon type={item.icon} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
