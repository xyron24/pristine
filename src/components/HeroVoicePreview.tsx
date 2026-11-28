"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Mic,
  PhoneOff,
  ShieldAlert,
} from "lucide-react";

interface PreviewScenario {
  id: string;
  tabLabel: string;
  spokenHindi: string;
  spokenEnglish: string;
  verdictType: "SCAM" | "CALL" | "SAFE";
  verdictBadge: string;
  replyHindi: string;
  replyEnglish: string;
}

const PREVIEW_SCENARIOS: PreviewScenario[] = [
  {
    id: "bijli-scam",
    tabLabel: "Fake Bijli SMS",
    spokenHindi: "“यह बिजली वाला संदेश असली है क्या?”",
    spokenEnglish: "Asked in Hindi: Is this electricity cutoff message real?",
    verdictType: "SCAM",
    verdictBadge: "DHOKHA · SCAM",
    replyHindi:
      "रुकिए! यह नकली संदेश है। आपकी बिजली आज रात नहीं कटेगी। QuickSupport ऐप बिल्कुल डाउनलोड न करें।",
    replyEnglish:
      "Fake tonight disconnection threat from a personal number pushing screen-share malware.",
  },
  {
    id: "digital-arrest",
    tabLabel: "Digital Arrest Call",
    spokenHindi: "“आधार से इलीगल पार्सल पकड़ा गया है, डिजिटल अरेस्ट...”",
    spokenEnglish: "Live incoming call intercepted mid-sentence at 6.5s",
    verdictType: "CALL",
    verdictBadge: "CALL BLOCKED",
    replyHindi:
      "रुकिए! पुलिस, CBI या TRAI फोन पर कभी पैसे नहीं मांगती। तुरंत कॉल काट दीजिए।",
    replyEnglish:
      "Call paused automatically with full-screen Red Shield before Rs. 50,000 extortion demand.",
  },
  {
    id: "mseb-bill",
    tabLabel: "Verified ₹1,420 Bill",
    spokenHindi: "“बिजली का बिल भर दो”",
    spokenEnglish: "Two-step spoken-consent read-back for official MSEDCL bill",
    verdictType: "SAFE",
    verdictBadge: "SURAKSHIT · SAFE",
    replyHindi:
      "यह MSEDCL का असली बिल है, राशि ₹1,420 और अंतिम तिथि 05 Dec। भरने के लिए बोलिए: हाँ, पे कर दो।",
    replyEnglish:
      "Official utility bill verified. Zero rupees move until explicit spoken confirmation.",
  },
];

const WAVE_HEIGHTS = [24, 42, 68, 92, 54, 84, 100, 62, 78, 46, 88, 56, 36, 64, 30];

interface HeroVoicePreviewProps {
  onLaunchApp?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function HeroVoicePreview({ onLaunchApp }: HeroVoicePreviewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = PREVIEW_SCENARIOS[activeIndex];

  const badgeTone =
    current.verdictType === "SAFE"
      ? "border-safe-border bg-safe-bg text-safe"
      : "border-scam-border bg-scam-bg text-scam";

  const barColor =
    current.verdictType === "SAFE" ? "bg-safe" : "bg-cobalt";

  return (
    <div className="rounded-2xl border border-paper-border bg-paper-card p-5 shadow-elevated sm:p-6">
      {/* Top Scenario Switcher (Clean Editorial Underline Tabs, Zero Slop Pills) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-paper-border pb-3.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink">
          <span
            className="h-2.5 w-2.5 rounded-full border border-ink/20 bg-limeSpark"
            aria-hidden="true"
          />
          <span>Interactive Voice Preview</span>
        </div>

        <div
          role="tablist"
          aria-label="Sample voice scenarios"
          className="flex flex-wrap gap-1"
        >
          {PREVIEW_SCENARIOS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              onClick={() => setActiveIndex(idx)}
              className={`min-h-[32px] cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors ${
                idx === activeIndex
                  ? "bg-ink text-white"
                  : "text-ink-muted hover:bg-paper-linen hover:text-ink"
              }`}
            >
              {item.tabLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Organic Voice Waveform Frame */}
      <div className="mt-5 flex items-center gap-4 rounded-xl border border-paper-border bg-paper-linen px-4 py-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cobalt text-white">
          <Mic className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-base font-bold text-ink wrap-anywhere sm:text-lg">
            {current.spokenHindi}
          </p>
          <p className="mt-0.5 text-xs font-medium text-ink-muted">
            {current.spokenEnglish}
          </p>
        </div>

        <div
          aria-hidden="true"
          className="hidden h-10 items-center gap-[3px] sm:flex"
        >
          {WAVE_HEIGHTS.map((heightPct, idx) => (
            <span
              key={idx}
              style={{
                height: `${Math.max(22, Math.round(heightPct * 0.36))}px`,
                animationDelay: `${idx * 90}ms`,
              }}
              className={`animate-voice-bar w-[3px] rounded-full ${barColor}`}
            />
          ))}
        </div>
      </div>

      {/* Verdict Response Card (Safety Status Colours Kept Pure & Unmistakable) */}
      <div className={`mt-4 rounded-xl border p-4 transition-colors ${badgeTone}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
            {current.verdictType === "SAFE" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : current.verdictType === "CALL" ? (
              <PhoneOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{current.verdictBadge}</span>
          </span>
          <span className="text-xs font-semibold opacity-80">
            Spoken aloud in calm Hindi
          </span>
        </div>

        <p className="mt-2.5 text-base font-bold leading-relaxed text-ink">
          {current.replyHindi}
        </p>
        <p className="mt-1 text-sm text-ink-muted">{current.replyEnglish}</p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 pt-1">
        <span className="text-xs font-medium text-ink-muted">
          Hindi, Hinglish &amp; English ready
        </span>
        <Link
          href="/app"
          onClick={onLaunchApp}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-cobalt transition-colors hover:text-cobalt-hover"
        >
          <span>Try live in companion</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
