"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  HeartHandshake,
  Lock,
  Mic,
  Volume2,
  WifiOff,
} from "lucide-react";
import { HeroVoicePreview } from "@/components/HeroVoicePreview";
import { Reveal } from "@/components/Reveal";
import type { RuntimeCapabilities } from "@/lib/env";
import type { UiLanguage } from "@/types/suraksha";

interface LandingPageProps {
  capabilities: RuntimeCapabilities;
}

const LANG_STORAGE_KEY = "pristine:lang:v1";

const THREAT_MARQUEE_ITEMS = [
  "Fake SBI PAN-KYC bit.ly Links",
  "Digital Arrest / TRAI Scam Calls",
  "MSEDCL 9:30 PM Disconnection Threats",
  "QuickSupport & AnyDesk Takeover Traps",
  "Viral Stop-Insulin Health Forwards",
  "Official Utility & Pension Verification",
  "Two-Step Spoken Bill Consent",
  "Instant WhatsApp Family Alerts",
];

const LANDING_COPY: Record<
  UiLanguage,
  {
    brandName: string;
    navHow: string;
    navWhy: string;
    navSafety: string;
    tryNow: string;
    eyebrow: string;
    heroLine1: string;
    heroAccent: string;
    heroLine2: string;
    heroSub: string;
    startSpeaking: string;
    seeHow: string;
    howTag: string;
    howHeading: string;
    howSub: string;
    steps: Array<{ num: string; title: string; body: string }>;
    whyTag: string;
    whyHeading: string;
    openWorkspace: string;
    safetyTag: string;
    safetyHeading: string;
    safetySub: string;
    ctaTag: string;
    ctaHeading: string;
    ctaSub: string;
    ctaButton: string;
  }
> = {
  en: {
    brandName: "PRISTINE",
    navHow: "How it works",
    navWhy: "Why it matters",
    navSafety: "Safety",
    tryNow: "Try it now",
    eyebrow: "Voice-first digital safety for Indian seniors",
    heroLine1: "Ask before you click.",
    heroAccent: "Peace of mind",
    heroLine2: "in your own voice.",
    heroSub:
      "Built for 65+ parents and grandparents. Speak naturally in Hindi or Hinglish to verify suspicious SMS alerts, interrupt Digital Arrest scam calls mid-sentence, or confirm bills without reading tiny English menus.",
    startSpeaking: "Start Speaking",
    seeHow: "See how it works",
    howTag: "How it works",
    howHeading: "Three calm steps from doubt to certainty.",
    howSub:
      "No tiny menus, no passwords, and no copy-pasting links. Just one clear button that starts and stops listening.",
    steps: [
      {
        num: "01",
        title: "Tap once and ask in Hindi or Hinglish",
        body: "Tap the large Speak button (or press Space) and ask naturally: “SBI wala SMS dekho” or “Yeh bijli wala message asli hai kya?”",
      },
      {
        num: "02",
        title: "Hear a respectful traffic-light verdict",
        body: "Our Indian scam guard checks sender headers, spoofed domains, OTP traps, and health forwards, replying aloud in slow, clear Hindi.",
      },
      {
        num: "03",
        title: "Act safely or alert your family in one phrase",
        body: "Pay verified bills only after explicit spoken consent (“Haan, pay kar do”), or say “Bete ko bhej do” to log a crisp summary for Rohan.",
      },
    ],
    whyTag: "Why it matters",
    whyHeading: "Every real Indian scam vector, handled in one place.",
    openWorkspace: "Open companion",
    safetyTag: "Safety by design",
    safetyHeading: "Built to protect reliably, even without cloud connectivity.",
    safetySub:
      "A safety companion for ageing parents should never break on a weak connection or mistakenly mark a scam as safe.",
    ctaTag: "Ready in seconds",
    ctaHeading: "Give your parents a calmer way to stay safe online.",
    ctaSub:
      "Open the interactive voice companion and simulated senior phone to try all four protection flows live.",
    ctaButton: "Open PRISTINE",
  },
  hinglish: {
    brandName: "PRISTINE",
    navHow: "Kaise kaam karta hai",
    navWhy: "Kyun zaroori hai",
    navSafety: "Suraksha",
    tryNow: "Abhi try karein",
    eyebrow: "Bharatiya buzurgon ke liye voice-first digital suraksha",
    heroLine1: "Click karne se pehle puchein.",
    heroAccent: "Bharosa aur sukoon",
    heroLine2: "apni hi awaaz mein.",
    heroSub:
      "65+ mata-pita aur dada-dadi ke liye bana. Hindi ya Hinglish mein seedha bolkar shaq wale SMS, nakli Digital Arrest call, ya bijli bill ki jaanch karein.",
    startSpeaking: "Bolna Shuru Karein",
    seeHow: "Kaise kaam karta hai",
    howTag: "Kaise kaam karta hai",
    howHeading: "Teen aasaan kadam, shaq se bharose tak.",
    howSub:
      "Na chhote English menu, na link copy-paste. Bas ek bada mic button dabakar puchein.",
    steps: [
      {
        num: "01",
        title: "Ek tap karein aur Hindi ya Hinglish mein puchein",
        body: "Mic button dabayein (ya Space key) aur seedha puchein: “SBI wala SMS dekho” ya “Yeh bijli wala message asli hai kya?”",
      },
      {
        num: "02",
        title: "Saaf Hindi awaaz mein Green, Red ya Amber jawab sunein",
        body: "Hamara Indian scam guard sender header, nakli link, OTP trap aur viral health forward jaanchkar aaram se Hindi mein batata hai.",
      },
      {
        num: "03",
        title: "Surakshit bill bharein ya bete ko alert bhejein",
        body: "Asli bill sirf “Haan, pay kar do” bolne par hi bhara jayega, aur “Bete ko bhej do” bolte hi Rohan ko summary mil jayegi.",
      },
    ],
    whyTag: "Kyun zaroori hai",
    whyHeading: "Har aam Bharatiya cyber dhokhe ka seedha suraksha kavach.",
    openWorkspace: "Live companion kholein",
    safetyTag: "Suraksha sabse pehle",
    safetyHeading: "Har waqt bharosemand, offline bhi aur online bhi.",
    safetySub:
      "Buzurgon ka suraksha saathi kabhi rukta nahi aur safety lock kisi bhi dhokhe ko safe nahi batata.",
    ctaTag: "Turant shuru karein",
    ctaHeading: "Apne mata-pita ko dein aasaan aur surakshit digital saathi.",
    ctaSub:
      "Interactive voice companion aur Senior Phone kholkar chaaron protection flows live test karein.",
    ctaButton: "PRISTINE Kholein",
  },
  hi: {
    brandName: "PRISTINE",
    navHow: "कैसे काम करता है",
    navWhy: "क्यों ज़रूरी है",
    navSafety: "सुरक्षा",
    tryNow: "अभी आज़माएँ",
    eyebrow: "भारतीय वरिष्ठ नागरिकों के लिए आवाज़-आधारित डिजिटल सुरक्षा",
    heroLine1: "क्लिक करने से पहले पूछें।",
    heroAccent: "मन की शांति",
    heroLine2: "अपनी ही आवाज़ में।",
    heroSub:
      "65+ माता-पिता और दादा-दादी के लिए बनाया गया। संदिग्ध SMS, नकली डिजिटल अरेस्ट कॉल या बिजली बिल की जांच के लिए बस हिंदी में बोलें।",
    startSpeaking: "बोलना शुरू करें",
    seeHow: "कैसे काम करता है",
    howTag: "कैसे काम करता है",
    howHeading: "संदेह से भरोसे तक केवल तीन आसान कदम।",
    howSub:
      "न छोटे अंग्रेज़ी मेनू, न लिंक कॉपी-पेस्ट। बस एक बड़ा माइक बटन दबाएँ और पूछें।",
    steps: [
      {
        num: "01",
        title: "एक बार टैप करें और हिंदी या हिंग्लिश में पूछें",
        body: "माइक बटन दबाएँ और पूछें: “SBI वाला SMS देखो” या “यह बिजली वाला संदेश असली है क्या?”",
      },
      {
        num: "02",
        title: "साफ़ हिंदी आवाज़ में सुरक्षित, धोखा या पक्का नहीं सुनें",
        body: "हमारा भारतीय स्कैम गार्ड हेडर, नकली लिंक, ओटीपी जाल और भ्रामक स्वास्थ्य संदेश जांचकर स्पष्ट हिंदी में बताता है।",
      },
      {
        num: "03",
        title: "सहमति से बिल भरें या एक वाक्य में परिवार को बताएं",
        body: "असली बिल केवल “हाँ, पे कर दो” बोलने पर ही भरा जाता है, और “बेटे को भेज दो” कहते ही परिवार लॉग में अलर्ट पहुंच जाता है।",
      },
    ],
    whyTag: "क्यों ज़रूरी है",
    whyHeading: "भारत के हर प्रमुख साइबर धोखे से एक ही जगह सुरक्षा।",
    openWorkspace: "लाइव साथी खोलें",
    safetyTag: "सुरक्षा सर्वोपरि",
    safetyHeading: "हर समय भरोसेमंद, ऑफ़लाइन भी और ऑनलाइन भी।",
    safetySub:
      "बुज़ुर्गों का सुरक्षा साथी कभी बंद नहीं होता और सेफ्टी लॉक किसी भी धोखे को सुरक्षित नहीं बताता।",
    ctaTag: "तुरंत शुरू करें",
    ctaHeading: "अपने माता-पिता को दें शांत और भरोसेमंद डिजिटल सुरक्षा।",
    ctaSub:
      "लाइव वॉइस साथी और सिम्युलेटेड फोन खोलकर चारों सुरक्षा फ़ीचर अभी आज़माएँ।",
    ctaButton: "PRISTINE खोलें",
  },
};

export function LandingPage({ capabilities }: LandingPageProps) {
  const router = useRouter();
  const [language, setLanguage] = useState<UiLanguage>("en");
  const [isLaunchingApp, setIsLaunchingApp] = useState(false);
  const isLiveLlm = capabilities.analysisMode === "live-llm";
  const t = LANDING_COPY[language];

  useEffect(() => {
    router.prefetch("/app");
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "hi" || saved === "hinglish" || saved === "en") {
        setLanguage(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [router]);

  const handleLaunchApp = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        router.push("/app");
        return;
      }

      setIsLaunchingApp(true);
      window.setTimeout(() => {
        router.push("/app");
      }, 600);
    },
    [router]
  );

  const handleLanguageChange = (next: UiLanguage) => {
    setLanguage(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Non-fatal
    }
  };

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <a
        href="#hero-heading"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-cobalt focus:px-5 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to content
      </a>

      {/* 1. Minimal Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-paper-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-ink transition-opacity hover:opacity-85"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/pristine-mark.png"
              alt="PRISTINE logo"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <span className="font-serif text-2xl font-bold tracking-wide text-ink">
              {t.brandName}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-base font-medium text-ink-muted lg:flex"
          >
            <a href="#how-it-works" className="transition-colors hover:text-cobalt">
              {t.navHow}
            </a>
            <a href="#why-it-matters" className="transition-colors hover:text-cobalt">
              {t.navWhy}
            </a>
            <a href="#safety" className="transition-colors hover:text-cobalt">
              {t.navSafety}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {/* Compact Language Toggle */}
            <div
              role="group"
              aria-label="Home page language selector"
              className="inline-flex rounded-full border border-paper-border bg-paper-linen p-0.5"
            >
              {(
                [
                  { id: "hi", label: "हिंदी" },
                  { id: "hinglish", label: "Hinglish" },
                  { id: "en", label: "EN" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={language === item.id}
                  onClick={() => handleLanguageChange(item.id)}
                  className={`min-h-[34px] cursor-pointer rounded-full px-3 text-xs font-semibold transition-colors ${language === item.id
                    ? "bg-white text-ink shadow-soft"
                    : "text-ink-muted hover:text-ink"
                    }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <Link
              href="/app"
              onClick={handleLaunchApp}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-cobalt px-5 py-2 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-cobalt-hover active:scale-95 sm:px-6 sm:text-base"
            >
              <span>{t.tryNow}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 2. Hero Section with Restrained Chartreuse (#E4F65B) Spark */}
        <section className="mx-auto max-w-7xl px-5 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-limeSpark-border bg-limeSpark px-4 py-1.5 text-sm font-semibold text-ink shadow-soft">
                <span
                  className="h-2 w-2 rounded-full bg-cobalt"
                  aria-hidden="true"
                />
                {t.eyebrow}
              </span>
            </Reveal>

            <Reveal delayMs={80}>
              <h1
                id="hero-heading"
                className="mt-6 font-serif text-5xl font-medium leading-[1.1] tracking-[-0.025em] text-ink sm:text-6xl lg:text-[66px]"
              >
                {t.heroLine1}{" "}
                <span className="relative inline-block italic text-cobalt">
                  <span className="relative z-10">{t.heroAccent}</span>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-0 right-0 -z-0 h-3 rounded-sm bg-limeSpark/80"
                  />
                </span>{" "}
                {t.heroLine2}
              </h1>
            </Reveal>

            <Reveal delayMs={150}>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-muted sm:text-xl">
                {t.heroSub}
              </p>
            </Reveal>

            <Reveal delayMs={210}>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/app"
                  onClick={handleLaunchApp}
                  className="inline-flex min-h-[56px] items-center gap-2.5 rounded-full bg-cobalt px-8 py-3.5 text-base font-semibold text-white shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:bg-cobalt-hover active:scale-95 sm:text-lg"
                >
                  <Mic className="h-5 w-5" aria-hidden="true" />
                  <span>{t.startSpeaking}</span>
                </Link>

                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[56px] items-center gap-2 rounded-full border border-paper-border bg-white px-7 py-3.5 text-base font-semibold text-ink transition-colors hover:border-limeSpark-border hover:bg-limeSpark-soft sm:text-lg"
                >
                  <span>{t.seeHow}</span>
                </a>
              </div>
            </Reveal>
          </div>

          {/* Hero Photography + Interactive Voice Preview Stage */}
          <Reveal delayMs={260} className="mt-14 sm:mt-16">
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="group relative overflow-hidden rounded-2xl border border-paper-border bg-paper-card shadow-soft lg:col-span-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-grandparent-voice.jpg"
                  alt="Indian grandfather calmly speaking to PRISTINE beside morning chai"
                  className="h-[320px] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] sm:h-[420px]"
                />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-paper-border bg-white/95 px-4 py-2.5 backdrop-blur-sm">
                  <span className="text-sm font-semibold text-ink">
                    “यह बिजली वाला संदेश असली है क्या?”
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cobalt">
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Calm Hindi Audio Reply
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroVoicePreview onLaunchApp={handleLaunchApp} />
              </div>
            </div>
          </Reveal>
        </section>

        {/* Royal Cobalt Threat Marquee with Subtle Chartreuse Dots */}
        <section
          aria-label="Protected Indian scam categories"
          className="overflow-hidden bg-cobalt py-4 text-white"
        >
          <div className="animate-marquee flex items-center gap-6">
            {[...THREAT_MARQUEE_ITEMS, ...THREAT_MARQUEE_ITEMS].map(
              (label, idx) => (
                <span
                  key={`${label}-${idx}`}
                  className="inline-flex shrink-0 items-center gap-3 text-sm font-semibold tracking-wide text-white/95"
                >
                  <span
                    className="h-2 w-2 rounded-full bg-limeSpark"
                    aria-hidden="true"
                  />
                  {label}
                </span>
              )
            )}
          </div>
        </section>

        {/* 3. How It Works (Step Badges in Crisp #E4F65B + Deep Navy #0A2540) */}
        <section
          id="how-it-works"
          className="mx-auto max-w-7xl px-5 py-20 sm:px-6 sm:py-28"
        >
          <Reveal>
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-cobalt">
                {t.howTag}
              </p>
              <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-ink sm:text-5xl">
                {t.howHeading}
              </h2>
              <p className="mt-4 text-lg text-ink-muted">{t.howSub}</p>
            </div>
          </Reveal>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {t.steps.map((step, idx) => (
              <Reveal key={step.num} delayMs={idx * 110}>
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border-2 border-paper-border bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-limeSpark hover:shadow-elevated">
                  <div className="relative h-56 overflow-hidden border-b border-paper-border bg-paper-linen p-5">
                    <span className="absolute left-4 top-4 z-10 rounded-full border border-limeSpark-border bg-limeSpark px-3.5 py-1 font-serif text-lg font-bold leading-none text-ink shadow-soft">
                      {step.num}
                    </span>

                    {/* Step 01 Visual: Tap once & ask in Hindi/Hinglish */}
                    {idx === 0 && (
                      <div className="flex h-full flex-col items-center justify-end gap-3 pt-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cobalt text-white ring-8 ring-cobalt/15 transition-transform duration-300 group-hover:scale-105">
                            <Mic className="h-6 w-6" aria-hidden="true" />
                          </div>
                          <div
                            aria-hidden="true"
                            className="flex h-8 items-center gap-1"
                          >
                            {[12, 24, 30, 18, 26, 14].map((h, i) => (
                              <span
                                key={i}
                                style={{
                                  height: `${h}px`,
                                  animationDelay: `${i * 110}ms`,
                                }}
                                className="animate-voice-bar w-1 rounded-full bg-cobalt"
                              />
                            ))}
                          </div>
                        </div>

                        <div className="w-full rounded-xl border border-paper-border bg-white px-3.5 py-2.5 shadow-soft">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                            Spoken Hindi · Space
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-ink">
                            “यह बिजली वाला संदेश असली है क्या?”
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Step 02 Visual: Respectful Traffic-Light Verdict */}
                    {idx === 1 && (
                      <div className="flex h-full flex-col justify-end gap-2.5 pt-6">
                        <div className="rounded-xl border border-scam-border bg-scam-bg p-3.5 shadow-soft">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-scam">
                            <span>DHOKHA · SCAM</span>
                            <span className="inline-flex items-center gap-1 text-ink">
                              <Volume2 className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
                              Hindi Audio
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs font-bold leading-snug text-ink">
                            “रुकिए! यह नकली बिजली संदेश है। कोई ऐप डाउनलोड न करें।”
                          </p>
                        </div>

                        <div className="flex items-center justify-between rounded-lg border border-paper-border bg-white px-3 py-1.5 text-[11px] font-semibold text-ink">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-safe" aria-hidden="true" />
                            Surakshit
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-scam" aria-hidden="true" />
                            Dhokha
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-caution" aria-hidden="true" />
                            Pakka Nahi
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Step 03 Visual: Safe Bill Consent + Family Escalation */}
                    {idx === 2 && (
                      <div className="flex h-full flex-col justify-end gap-2.5 pt-6">
                        <div className="flex items-center justify-between rounded-xl border border-safe-border bg-safe-bg px-3.5 py-2 text-xs font-bold text-safe">
                          <span>MSEDCL ₹1,420</span>
                          <span>“Haan, pay kar do” ✓</span>
                        </div>

                        <div className="rounded-xl border border-paper-border bg-white p-3.5 shadow-soft">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-cobalt">
                              Rohan (Beta) · Family Alert
                            </span>
                            <span className="text-scam">Flagged</span>
                          </div>
                          <p className="mt-1 text-xs font-medium text-ink">
                            Fake SBI KYC SMS blocked. No OTP or money shared.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="font-serif text-2xl font-medium leading-snug text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-base leading-relaxed text-ink-muted">
                      {step.body}
                    </p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* 4. Why It Matters (Clean Editorial Grid - Zero Generic Pill Clutter) */}
        <section
          id="why-it-matters"
          className="border-y border-paper-border bg-paper-linen/80 py-20 sm:py-28"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <p className="text-sm font-bold uppercase tracking-[0.14em] text-cobalt">
                    {t.whyTag}
                  </p>
                  <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-ink sm:text-5xl">
                    {t.whyHeading}
                  </h2>
                </div>

                <Link
                  href="/app"
                  onClick={handleLaunchApp}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-paper-border bg-white px-6 py-2.5 text-base font-semibold text-ink transition-colors hover:border-limeSpark-border hover:bg-limeSpark-soft active:scale-95"
                >
                  <span>{t.openWorkspace}</span>
                  <ArrowRight className="h-4 w-4 text-cobalt" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {[
                {
                  index: "01 · INBOX PROTECTION",
                  title: "Voice Inbox Check (SMS & WhatsApp)",
                  body: "Spots fake SBI YONO KYC links, tonight MSEDCL power-cut threats, viral stop-insulin forwards, and suspicious courier domains while verifying genuine utility bills and EPFO pension credits.",
                  footerType: "verdicts" as const,
                },
                {
                  index: "02 · LIVE CALL SHIELD",
                  title: "Digital Arrest Call Interrupter",
                  body: "Listens to simulated incoming TRAI, Cyber Crime, and QuickSupport scam calls in real time, pauses the call mid-sentence under 7 seconds, flashes a full-screen Red Shield, and warns aloud to hang up.",
                  footerText: "Includes normal family call check with zero false alarms",
                  footerCta: "Try call shield",
                },
                {
                  index: "03 · SPOKEN BILL GATE",
                  title: "Two-Step Spoken-Consent Bills",
                  body: "Reads biller, consumer number, exact amount (₹1,420), and due date aloud first. Saying “Baad mein” or anything hesitant cancels safely; only an explicit “Haan, pay kar do” completes payment.",
                  footerText: "Zero rupees move without explicit spoken confirmation",
                  footerCta: "Try bill read-back",
                },
                {
                  index: "04 · FAMILY LOOP",
                  title: "One-Phrase Family Escalation",
                  body: "Say “Bete ko bhej do” on any Red or Amber alert to post a structured bilingual summary card in Rohan's Family Log with matched red flags, WhatsApp share link, and warm Hindi reassurance.",
                  footerText: "Saves your last 10 checks with 1-tap audio replay",
                  footerCta: "Open family log",
                },
              ].map((card, idx) => (
                <Reveal key={card.index} delayMs={idx * 70}>
                  <article className="group flex h-full flex-col justify-between rounded-2xl border-2 border-paper-border bg-white p-7 shadow-soft transition-all duration-200 hover:border-limeSpark hover:shadow-elevated">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-cobalt">
                        {card.index}
                      </p>
                      <h3 className="mt-3 font-serif text-2xl font-medium text-ink sm:text-[28px]">
                        {card.title}
                      </h3>
                      <p className="mt-3 text-base leading-relaxed text-ink-muted">
                        {card.body}
                      </p>
                    </div>

                    <div className="mt-7 border-t border-paper-border pt-4">
                      {card.footerType === "verdicts" ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-5 text-sm font-semibold text-ink">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full bg-safe"
                                aria-hidden="true"
                              />
                              Surakshit
                            </span>
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full bg-scam"
                                aria-hidden="true"
                              />
                              Dhokha
                            </span>
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full bg-caution"
                                aria-hidden="true"
                              />
                              Pakka Nahi
                            </span>
                          </div>

                          <Link
                            href="/app"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-cobalt transition-colors hover:text-cobalt-hover"
                          >
                            <span>Check inbox</span>
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                          <span className="font-medium text-ink-muted">
                            {card.footerText}
                          </span>
                          <Link
                            href="/app"
                            className="inline-flex items-center gap-1 font-semibold text-cobalt transition-colors hover:text-cobalt-hover"
                          >
                            <span>{card.footerCta}</span>
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                      )}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Safety & Trust Architecture */}
        <section
          id="safety"
          className="mx-auto max-w-7xl px-5 py-20 sm:px-6 sm:py-28"
        >
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Reveal>
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-cobalt">
                  {t.safetyTag}
                </p>
                <h2 className="mt-3 font-serif text-4xl font-medium tracking-tight text-ink sm:text-5xl">
                  {t.safetyHeading}
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-ink-muted">
                  {t.safetySub}
                </p>

                <div className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-limeSpark-border bg-limeSpark-soft px-4 py-2 text-sm font-semibold text-ink">
                  <span
                    className="h-2 w-2 rounded-full bg-cobalt"
                    aria-hidden="true"
                  />
                  <span>
                    {isLiveLlm
                      ? "Enhanced AI + Local Safety Guard Active"
                      : "Private Local Safety Guard Active"}
                  </span>
                </div>
              </Reveal>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  icon: Lock,
                  title: "Non-Downgrade Safety Lock",
                  body: "Deterministic Indian scam rules always run first. Even when cloud AI is active, a high-risk scam can never be downgraded to safe.",
                },
                {
                  icon: WifiOff,
                  title: "Always-On Local Protection",
                  body: "Core SMS, call interruption, and bill-safety checks run locally without depending on fragile external servers.",
                },
                {
                  icon: HeartHandshake,
                  title: "Respectful Hindi (“Aap” Register)",
                  body: "Warm, calm explanations tailored for Indian elders, with A / A+ text scaling, large touch targets, and color + icon + audio cues.",
                },
                {
                  icon: CheckCircle2,
                  title: "Fail-Toward-Caution Design",
                  body: "Unverified domains, vague links, and hesitant payment replies always default to caution or safe cancellation, never silent approval.",
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.title} delayMs={idx * 80}>
                    <div className="h-full rounded-2xl border border-paper-border bg-white p-6 shadow-soft transition-colors hover:border-ink/25">
                      <Icon
                        className="h-6 w-6 text-cobalt"
                        aria-hidden="true"
                      />
                      <h3 className="mt-4 font-serif text-xl font-medium text-ink">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                        {item.body}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. Royal Cobalt Closing CTA Banner (Clean, No Developer Links) */}
        <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-6 sm:pb-28">
          <Reveal>
            <div className="overflow-hidden rounded-3xl bg-cobalt text-white shadow-elevated">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="p-8 sm:p-12 lg:col-span-7">
                  <span className="inline-flex items-center gap-2 rounded-full bg-limeSpark px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-ink">
                    {t.ctaTag}
                  </span>
                  <h2 className="mt-4 font-serif text-4xl font-medium leading-tight tracking-tight text-white sm:text-5xl">
                    {t.ctaHeading}
                  </h2>
                  <p className="mt-4 max-w-xl text-lg text-white/85">
                    {t.ctaSub}
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link
                      href="/app"
                      onClick={handleLaunchApp}
                      className="inline-flex min-h-[56px] items-center gap-2.5 rounded-full bg-white px-8 py-3.5 text-base font-bold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:bg-limeSpark active:scale-95 sm:text-lg"
                    >
                      <Mic className="h-5 w-5 text-cobalt" aria-hidden="true" />
                      <span>{t.ctaButton}</span>
                    </Link>
                  </div>
                </div>

                <div className="h-64 lg:col-span-5 lg:h-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/flow-call-protection.jpg"
                    alt="Smiling Indian grandmother feeling safe at home"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-paper-border bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-ink-muted sm:px-6">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/pristine-mark.png"
              alt="PRISTINE logo"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <span className="font-serif text-lg font-bold tracking-wide text-ink">
              {t.brandName}
            </span>
            <span>· Voice-first digital safety for Indian seniors</span>
          </div>
          <div className="flex items-center gap-6 font-medium">
            <a href="#how-it-works" className="hover:text-cobalt">
              {t.navHow}
            </a>
            <a href="#safety" className="hover:text-cobalt">
              {t.navSafety}
            </a>
            <Link
              href="/app"
              onClick={handleLaunchApp}
              className="font-semibold text-cobalt hover:text-cobalt-hover"
            >
              Launch App →
            </Link>
          </div>
        </div>
      </footer>

      {/* Smooth Brand Launch Transition Veil when entering /app */}
      {isLaunchingApp && (
        <div
          role="status"
          aria-live="polite"
          className="animate-launch-veil fixed inset-0 z-50 flex flex-col items-center justify-center bg-cobalt text-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/pristine-mark.png"
            alt=""
            className="h-24 w-24 rounded-full bg-white p-1.5 shadow-elevated ring-8 ring-limeSpark/40"
          />
          <div aria-hidden="true" className="mt-6 flex h-8 items-center gap-1.5">
            {[16, 28, 34, 22, 30, 16].map((h, i) => (
              <span
                key={i}
                style={{
                  height: `${h}px`,
                  animationDelay: `${i * 80}ms`,
                }}
                className="animate-voice-bar w-1.5 rounded-full bg-limeSpark"
              />
            ))}
          </div>
          <p className="mt-5 font-serif text-2xl font-medium tracking-wide text-white">
            {language === "hi"
              ? "PRISTINE खुल रहा है..."
              : language === "hinglish"
                ? "PRISTINE khul raha hai..."
                : "Opening PRISTINE..."}
          </p>
        </div>
      )}
    </div>
  );
}
