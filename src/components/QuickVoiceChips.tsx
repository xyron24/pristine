"use client";

import {
  HeartPulse,
  Landmark,
  Mic,
  ReceiptIndianRupee,
  Users,
  Zap,
} from "lucide-react";
import type { UiLanguage } from "@/types/suraksha";

interface QuickPromptItem {
  id: string;
  utterance: string;
  labelHi: string;
  labelHinglish: string;
  labelEn: string;
  icon: "zap" | "bank" | "health" | "bill" | "family";
}

const QUICK_PROMPTS: QuickPromptItem[] = [
  {
    id: "prompt-bijli-scam",
    utterance: "Yeh bijli wala message asli hai kya?",
    labelHi: "“यह बिजली वाला संदेश असली है क्या?”",
    labelHinglish: "“Yeh bijli wala message asli hai kya?”",
    labelEn: "“Is this electricity SMS real?”",
    icon: "zap",
  },
  {
    id: "prompt-sbi-kyc",
    utterance: "SBI wala SMS dekho, asli hai kya?",
    labelHi: "“SBI वाला SMS देखो”",
    labelHinglish: "“SBI wala SMS dekho”",
    labelEn: "“Check the SBI KYC SMS”",
    icon: "bank",
  },
  {
    id: "prompt-sugar-cure",
    utterance: "Sugar ki dawai wala forward sahi hai kya?",
    labelHi: "“शुगर की दवाई वाला संदेश सही है?”",
    labelHinglish: "“Sugar ki dawai wala forward sahi hai?”",
    labelEn: "“Is the diabetes cure forward safe?”",
    icon: "health",
  },
  {
    id: "prompt-pay-bill",
    utterance: "Bijli ka bill bhar do",
    labelHi: "“बिजली का बिल भर दो”",
    labelHinglish: "“Bijli ka bill bhar do”",
    labelEn: "“Pay my MSEDCL electricity bill”",
    icon: "bill",
  },
  {
    id: "prompt-escalate",
    utterance: "Bete ko bhej do",
    labelHi: "“बेटे को भेज दो”",
    labelHinglish: "“Bete ko bhej do”",
    labelEn: "“Send this alert to Beta”",
    icon: "family",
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
      return <Landmark className="h-4 w-4 shrink-0 text-scam" aria-hidden="true" />;
    case "health":
      return <HeartPulse className="h-4 w-4 shrink-0 text-caution" aria-hidden="true" />;
    case "bill":
      return (
        <ReceiptIndianRupee
          className="h-4 w-4 shrink-0 text-safe"
          aria-hidden="true"
        />
      );
    case "family":
      return <Users className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />;
  }
}

export function QuickVoiceChips({
  language,
  disabled,
  onSelectPrompt,
}: QuickVoiceChipsProps) {
  const heading =
    language === "hi"
      ? "बोलकर पूछने के उदाहरण (1-टैप डेमो)"
      : language === "hinglish"
        ? "1-Tap Spoken Prompts (Mic ke bina bhi test karein)"
        : "1-Tap Spoken Prompts (Zero-Mic Judge Shortcuts)";

  return (
    <div className="mt-5 border-t border-paper-border pt-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
        <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{heading}</span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2.5">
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
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-paper-border bg-paper px-3.5 py-2 text-left text-sm font-bold text-ink transition-colors hover:border-ink-muted hover:bg-paper-linen disabled:cursor-not-allowed disabled:opacity-60"
            >
              <PromptIcon type={item.icon} />
              <span className="wrap-anywhere">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
