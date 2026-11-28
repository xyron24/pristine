"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  Columns2,
  Maximize2,
  MessageSquare,
  PhoneIncoming,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import { CompanionPanel } from "@/components/CompanionPanel";
import type { SafetyHistoryItem } from "@/components/HistoryDrawer";
import type { CallInterruptPayload } from "@/components/IncomingCallSimulator";
import { RedShieldOverlay } from "@/components/RedShieldOverlay";
import {
  SimulatedPhone,
  type PhoneTab,
  type TourStepId,
} from "@/components/SimulatedPhone";
import { SEED_MESSAGES } from "@/data/seedMessages";
import { useVoiceIO } from "@/hooks/useVoiceIO";
import {
  createBillReadbackSession,
  createInitialConsentState,
  transitionConsentState,
  type ConsentMachineState,
} from "@/lib/consentMachine";
import { getUiCopy } from "@/lib/copy";
import type { RuntimeCapabilities } from "@/lib/env";
import type {
  AnalysisResult,
  BillPaymentReceipt,
  FamilyAlert,
  InboxMessage,
  UiLanguage,
  VerdictLevel,
} from "@/types/suraksha";

const STORAGE_KEYS = {
  history: "buzurg-suraksha:history:v1",
  alerts: "buzurg-suraksha:alerts:v1",
  receipts: "buzurg-suraksha:receipts:v1",
  language: "buzurg-suraksha:lang:v1",
};

type DesktopWorkspaceMode = "split" | "focus-companion" | "expand-phone";

interface WorkspaceShellProps {
  capabilities: RuntimeCapabilities;
}

export function WorkspaceShell({ capabilities }: WorkspaceShellProps) {
  const [language, setLanguage] = useState<UiLanguage>("hi");
  const [largeText, setLargeText] = useState(false);
  const [desktopMode, setDesktopMode] = useState<DesktopWorkspaceMode>("split");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [messages, setMessages] = useState<InboxMessage[]>(SEED_MESSAGES);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    SEED_MESSAGES[0]?.id ?? null
  );
  const [activePhoneTab, setActivePhoneTab] = useState<PhoneTab>("inbox");

  const [isAnalysing, setIsAnalysing] = useState(false);
  const [lastTranscript, setLastTranscript] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [matchedMessage, setMatchedMessage] = useState<InboxMessage | null>(null);
  const [ambiguousElectricityNote, setAmbiguousElectricityNote] = useState<
    string | undefined
  >(undefined);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [activeCallInterrupt, setActiveCallInterrupt] =
    useState<CallInterruptPayload | null>(null);
  const [consentState, setConsentState] = useState<ConsentMachineState>(() =>
    createInitialConsentState()
  );
  const [isSubmittingBill, setIsSubmittingBill] = useState(false);

  const [familyAlerts, setFamilyAlerts] = useState<FamilyAlert[]>([]);
  const [billReceipts, setBillReceipts] = useState<BillPaymentReceipt[]>([]);
  const [historyItems, setHistoryItems] = useState<SafetyHistoryItem[]>([]);
  const [unreadFamilyCount, setUnreadFamilyCount] = useState(0);
  const [completedTourSteps, setCompletedTourSteps] = useState<TourStepId[]>([]);
  const [hydratedStorage, setHydratedStorage] = useState(false);

  const markTourStepDone = useCallback((step: TourStepId) => {
    setCompletedTourSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
  }, []);

  // Hydrate persisted language, family alerts, demo receipts, and last-10 safety history
  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(STORAGE_KEYS.language);
      const savedHistory = window.localStorage.getItem(STORAGE_KEYS.history);
      const savedAlerts = window.localStorage.getItem(STORAGE_KEYS.alerts);
      const savedReceipts = window.localStorage.getItem(STORAGE_KEYS.receipts);
      if (savedLang === "hi" || savedLang === "hinglish" || savedLang === "en") {
        setLanguage(savedLang);
      }
      if (savedHistory) setHistoryItems(JSON.parse(savedHistory));
      if (savedAlerts) setFamilyAlerts(JSON.parse(savedAlerts));
      if (savedReceipts) setBillReceipts(JSON.parse(savedReceipts));
    } catch {
      // Ignore storage errors in private browsing mode
    } finally {
      setHydratedStorage(true);
    }
  }, []);

  const handleLanguageChange = (next: UiLanguage) => {
    setLanguage(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.language, next);
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    if (!hydratedStorage) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.history,
        JSON.stringify(historyItems.slice(0, 10))
      );
      window.localStorage.setItem(
        STORAGE_KEYS.alerts,
        JSON.stringify(familyAlerts.slice(0, 15))
      );
      window.localStorage.setItem(
        STORAGE_KEYS.receipts,
        JSON.stringify(billReceipts.slice(0, 15))
      );
    } catch {
      // Non-fatal if storage quota unavailable
    }
  }, [billReceipts, familyAlerts, historyItems, hydratedStorage]);

  const recordHistory = useCallback((entry: Omit<SafetyHistoryItem, "id" | "timestamp">) => {
    setHistoryItems((prev) =>
      [
        {
          ...entry,
          id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ].slice(0, 10)
    );
  }, []);

  const copy = getUiCopy(language);
  const runAnalysisRef = useRef<
    (params: {
      utterance?: string;
      selectedId?: string | null;
      overrideMessages?: InboxMessage[];
    }) => Promise<void>
  >(async () => undefined);

  const voice = useVoiceIO({
    capabilities,
    onFinalTranscript: (transcript) => {
      void runAnalysisRef.current({ utterance: transcript });
    },
  });

  const escalateToFamily = useCallback(
    async (params: {
      sourceType: "MESSAGE" | "SCAM_CALL";
      verdict: VerdictLevel;
      senderLabel: string;
      originalSnippet: string;
      matchedReasons: string[];
    }) => {
      try {
        const res = await fetch("/api/escalate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipientName: "Rohan (Beta)",
            ...params,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.alert) {
          setActionFeedback("Could not send family alert. Please retry.");
          return;
        }

        const createdAlert = data.alert as FamilyAlert;
        setFamilyAlerts((prev) => [createdAlert, ...prev].slice(0, 15));
        setUnreadFamilyCount((prev) => prev + 1);
        markTourStepDone("alert-beta");
        setActivePhoneTab("family");
        if (desktopMode === "focus-companion") {
          setDesktopMode("split");
        }
        setActionFeedback(
          `Alert sent to ${createdAlert.recipientName}. Visible in the Family Log tab.`
        );
        voice.playVerdictCue("SURAKSHIT");
        if (data.spokenHindi) {
          void voice.speak(data.spokenHindi);
        }
      } catch {
        setActionFeedback("Could not send family alert due to network error.");
      }
    },
    [desktopMode, markTourStepDone, voice]
  );

  const submitBillConsent = useCallback(
    async (utterance: string) => {
      if (
        consentState.phase !== "AWAITING_SPOKEN_CONSENT" ||
        !consentState.session
      ) {
        return;
      }

      setIsSubmittingBill(true);
      setLastTranscript(utterance);

      try {
        const res = await fetch("/api/pay-bill", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messageId: consentState.session.messageId,
            readbackNonce: consentState.session.readbackNonce,
            consentUtterance: utterance,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          setConsentState((prev) =>
            transitionConsentState(prev, {
              type: "CANCEL",
              reason: data.error || "Payment verification failed.",
              utterance,
            })
          );
          voice.playVerdictCue("PAKKA_NAHI");
          return;
        }

        if (data.status === "PAID" && data.receipt) {
          const paidReceipt = data.receipt as BillPaymentReceipt;
          setConsentState((prev) =>
            transitionConsentState(prev, {
              type: "MARK_PAID",
              receipt: paidReceipt,
              utterance,
            })
          );
          setBillReceipts((prev) => [paidReceipt, ...prev].slice(0, 15));
          markTourStepDone("pay-bill");
          recordHistory({
            kind: "BILL_PAID",
            verdict: "SURAKSHIT",
            title: `Paid ${paidReceipt.billerName} (₹${paidReceipt.amountInr.toLocaleString("en-IN")})`,
            snippet: `Receipt ${paidReceipt.receiptId}`,
            spokenHindi:
              data.spokenHindi ||
              `भुगतान पूरा हुआ। रसीद संख्या ${paidReceipt.receiptId} है।`,
          });
          voice.playVerdictCue("SURAKSHIT");
          if (data.spokenHindi) {
            void voice.speak(data.spokenHindi);
          }
          return;
        }

        setConsentState((prev) =>
          transitionConsentState(prev, {
            type: "CANCEL",
            reason: data.reason || "Cancelled safely by user.",
            utterance,
          })
        );
        voice.playVerdictCue("PAKKA_NAHI");
        if (data.spokenHindi) {
          void voice.speak(data.spokenHindi);
        }
      } catch {
        setConsentState((prev) =>
          transitionConsentState(prev, {
            type: "CANCEL",
            reason: "Network error during payment consent. Cancelled safely.",
            utterance,
          })
        );
      } finally {
        setIsSubmittingBill(false);
      }
    },
    [consentState, markTourStepDone, recordHistory, voice]
  );

  const startBillReadback = useCallback(
    (targetMessage: InboxMessage, targetAnalysis: AnalysisResult) => {
      const session = createBillReadbackSession(targetMessage, targetAnalysis);
      if (!session) {
        setActionFeedback(
          "Payment is blocked: only verified SURAKSHIT bills can enter spoken consent."
        );
        return;
      }

      setConsentState((prev) =>
        transitionConsentState(prev, { type: "START_READBACK", session })
      );
      markTourStepDone("pay-bill");
      voice.playVerdictCue("SURAKSHIT");
      void voice.speak(session.readbackSpokenHi);
    },
    [markTourStepDone, voice]
  );

  const runAnalysis = useCallback(
    async (params: {
      utterance?: string;
      selectedId?: string | null;
      overrideMessages?: InboxMessage[];
    }) => {
      // While awaiting Step 2 spoken consent, any voice/text input goes strictly to the consent gate
      if (
        consentState.phase === "AWAITING_SPOKEN_CONSENT" &&
        params.utterance &&
        !params.selectedId
      ) {
        await submitBillConsent(params.utterance);
        return;
      }

      const currentMessages = params.overrideMessages ?? messages;
      const customMessages = currentMessages.filter((m) => m.isCustom);

      setIsAnalysing(true);
      setActionFeedback(null);
      setConsentState(createInitialConsentState());
      if (params.utterance) {
        setLastTranscript(params.utterance);
      }

      try {
        const res = await fetch("/api/analyse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            utterance: params.utterance,
            selectedMessageId: params.selectedId ?? selectedMessageId,
            customMessages,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          setActionFeedback("Could not check that message. Please try again.");
          return;
        }

        const resolvedMsg: InboxMessage | null =
          data.resolution?.matchedMessage ?? null;
        if (resolvedMsg) {
          setMatchedMessage(resolvedMsg);
          setSelectedMessageId(resolvedMsg.id);
        } else {
          setMatchedMessage(null);
        }

        if (data.analysis) {
          const nextAnalysis = data.analysis as AnalysisResult;
          setAnalysis(nextAnalysis);
          setAmbiguousElectricityNote(data.ambiguousElectricityNote);

          // If user explicitly asked to pay a verified bill, launch Step 1 Read-Back immediately
          if (
            data.resolution?.intent === "PAY_BILL" &&
            resolvedMsg &&
            nextAnalysis.canPayBill
          ) {
            startBillReadback(resolvedMsg, nextAnalysis);
            return;
          }

          if (nextAnalysis.verdict === "DHOKHA") {
            markTourStepDone("scam-sms");
          }

          recordHistory({
            kind: "MESSAGE_CHECK",
            verdict: nextAnalysis.verdict,
            title:
              language === "hi"
                ? nextAnalysis.headlineHi
                : nextAnalysis.headlineEn,
            snippet: resolvedMsg
              ? `${resolvedMsg.senderHeader}: ${resolvedMsg.previewEn}`
              : params.utterance ?? "Spoken query",
            spokenHindi: nextAnalysis.spokenHindi,
          });

          voice.playVerdictCue(nextAnalysis.verdict);
          void voice.speak(nextAnalysis.spokenHindi, {
            urgent: nextAnalysis.verdict === "DHOKHA",
          });
        } else if (data.controlAction === "REPEAT_SPEECH" && analysis) {
          void voice.speak(analysis.spokenHindi, {
            urgent: analysis.verdict === "DHOKHA",
          });
          setActionFeedback("Replaying the explanation aloud.");
        } else if (data.controlAction === "ESCALATE_FAMILY") {
          const targetMsg =
            matchedMessage ??
            messages.find((m) => m.id === selectedMessageId) ??
            messages[0];
          const verdictToSend: VerdictLevel =
            analysis?.verdict ?? "PAKKA_NAHI";
          const reasons =
            analysis?.redFlags.map((f) => f.labelEn) ?? [
              "Flagged by Dada Ji for family confirmation.",
            ];
          await escalateToFamily({
            sourceType: "MESSAGE",
            verdict: verdictToSend,
            senderLabel: targetMsg?.senderHeader ?? "Unknown Sender",
            originalSnippet:
              targetMsg?.body ?? lastTranscript ?? "Suspicious message",
            matchedReasons: reasons,
          });
        }
      } catch {
        setActionFeedback("Network check failed. Please retry.");
      } finally {
        setIsAnalysing(false);
      }
    },
    [
      analysis,
      consentState.phase,
      escalateToFamily,
      language,
      lastTranscript,
      markTourStepDone,
      matchedMessage,
      messages,
      recordHistory,
      selectedMessageId,
      startBillReadback,
      submitBillConsent,
      voice,
    ]
  );

  useEffect(() => {
    runAnalysisRef.current = runAnalysis;
  }, [runAnalysis]);

  const handleTriggerTourStep = useCallback(
    (step: TourStepId) => {
      if (desktopMode === "focus-companion") {
        setDesktopMode("split");
      }

      if (step === "scam-sms") {
        setActivePhoneTab("inbox");
        setMobileDrawerOpen(false);
        void runAnalysis({
          utterance: "Yeh bijli wala message asli hai kya?",
          selectedId: "msg-bijli-scam",
        });
        return;
      }

      if (step === "scam-call") {
        setActivePhoneTab("call");
        markTourStepDone("scam-call");
        return;
      }

      if (step === "pay-bill") {
        setActivePhoneTab("inbox");
        setMobileDrawerOpen(false);
        void runAnalysis({
          utterance: "Bijli ka bill bhar do",
          selectedId: "msg-mseb-bill",
        });
        return;
      }

      if (step === "alert-beta") {
        setMobileDrawerOpen(false);
        const sbiMsg =
          messages.find((m) => m.id === "msg-sbi-kyc") ?? messages[0];
        void escalateToFamily({
          sourceType: "MESSAGE",
          verdict: "DHOKHA",
          senderLabel: sbiMsg?.senderHeader ?? "+91 98312 44019",
          originalSnippet:
            sbiMsg?.body ??
            "Fake SBI YONO PAN-KYC account block with bit.ly link and OTP request.",
          matchedReasons: [
            "Sent from personal mobile number impersonating SBI.",
            "Uses shortened bit.ly link and demands OTP immediately.",
          ],
        });
      }
    },
    [desktopMode, escalateToFamily, markTourStepDone, messages, runAnalysis]
  );

  // Spacebar toggles Speak/Stop; 1-4 run the Judge Tour; Escape stops voice/audio or closes drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.repeat || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === "Escape") {
        if (voice.isListening) {
          voice.stopListening();
        }
        if (voice.isSpeaking) {
          voice.stopSpeaking();
        }
        if (mobileDrawerOpen) {
          setMobileDrawerOpen(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const inEditable =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable;

      if (inEditable) {
        return;
      }

      if (e.key === "1") {
        handleTriggerTourStep("scam-sms");
        return;
      }
      if (e.key === "2") {
        handleTriggerTourStep("scam-call");
        return;
      }
      if (e.key === "3") {
        handleTriggerTourStep("pay-bill");
        return;
      }
      if (e.key === "4") {
        handleTriggerTourStep("alert-beta");
        return;
      }

      if (e.code !== "Space" || tag === "button") {
        return;
      }
      e.preventDefault();
      voice.toggleListening();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleTriggerTourStep, mobileDrawerOpen, voice]);

  const handleSelectAndCheck = (message: InboxMessage) => {
    setSelectedMessageId(message.id);
    setMobileDrawerOpen(false);
    if (desktopMode === "expand-phone") {
      setDesktopMode("split");
    }
    void runAnalysis({
      utterance: `Check ${message.senderName} message`,
      selectedId: message.id,
    });
  };

  const handleAddCustomMessage = (custom: InboxMessage) => {
    const updated = [custom, ...messages];
    setMessages(updated);
    setSelectedMessageId(custom.id);
    setMobileDrawerOpen(false);
    if (desktopMode === "expand-phone") {
      setDesktopMode("split");
    }
    void runAnalysis({
      utterance: `Check ${custom.senderName} message`,
      selectedId: custom.id,
      overrideMessages: updated,
    });
  };

  const handlePhoneTabChange = (tab: PhoneTab) => {
    setActivePhoneTab(tab);
    if (tab === "family") {
      setUnreadFamilyCount(0);
    }
  };

  const openDockedTab = (tab: PhoneTab) => {
    handlePhoneTabChange(tab);
    setDesktopMode("split");
  };

  const handleScamCallInterrupt = useCallback(
    (payload: CallInterruptPayload) => {
      // Auto-expand companion & close mobile drawer so senior sees the Red Shield cleanly
      if (desktopMode === "expand-phone") {
        setDesktopMode("split");
      }
      setMobileDrawerOpen(false);
      setActiveCallInterrupt(payload);
      markTourStepDone("scam-call");
      recordHistory({
        kind: "SCAM_CALL",
        verdict: "DHOKHA",
        title: `Blocked Scam Call (${payload.callerNumber})`,
        snippet: payload.callerLabel,
        spokenHindi: payload.monitorResult.spokenWarningHi,
      });
      voice.playVerdictCue("DHOKHA");
      if (payload.monitorResult.spokenWarningHi) {
        void voice.speak(payload.monitorResult.spokenWarningHi, {
          urgent: true,
        });
      }
    },
    [desktopMode, markTourStepDone, recordHistory, voice]
  );

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-4 focus:py-3 focus:text-base focus:font-bold focus:text-white"
      >
        Skip to Buzurg Suraksha Companion
      </a>

      {/* Top Utility Bar: Clean Off-White Header with Back-to-Home Link */}
      <header className="sticky top-0 z-30 border-b border-paper-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Buzurg Suraksha Home"
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-paper-border bg-paper-linen px-3.5 text-sm font-semibold text-ink-muted transition-colors hover:bg-paper-sky hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Home</span>
            </Link>

            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cobalt text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {copy.brandTitle}
              </h1>
              <p className="hidden text-xs font-medium text-ink-muted sm:block">
                {copy.brandSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Segmented Control */}
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex rounded-full border border-paper-border bg-paper-linen p-1"
            >
              {(
                [
                  { id: "hi", label: "हिंदी" },
                  { id: "hinglish", label: "Hinglish" },
                  { id: "en", label: "English" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={language === item.id}
                  onClick={() => handleLanguageChange(item.id)}
                  className={`min-h-[36px] cursor-pointer rounded-full px-3.5 text-sm font-semibold transition-colors ${
                    language === item.id
                      ? "bg-white text-ink shadow-soft"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Text Size Toggle (A / A+) */}
            <button
              type="button"
              aria-pressed={largeText}
              aria-label="Toggle extra large text for eyesight comfort"
              onClick={() => setLargeText((prev) => !prev)}
              className={`min-h-[44px] cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors ${
                largeText
                  ? "border-cobalt bg-cobalt text-white"
                  : "border-paper-border bg-white text-ink hover:bg-paper-linen"
              }`}
            >
              {largeText ? "A+ On" : "A / A+"}
            </button>

            {/* Desktop 3-Mode Layout Switcher (>= 1280px) */}
            <div
              role="group"
              aria-label="Desktop workspace layout"
              className="hidden items-center rounded-full border border-paper-border bg-paper-linen p-1 xl:inline-flex"
            >
              <button
                type="button"
                aria-pressed={desktopMode === "focus-companion"}
                onClick={() => setDesktopMode("focus-companion")}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                  desktopMode === "focus-companion"
                    ? "bg-cobalt text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.focusSeniorLabel}</span>
              </button>

              <button
                type="button"
                aria-pressed={desktopMode === "split"}
                onClick={() => setDesktopMode("split")}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                  desktopMode === "split"
                    ? "bg-white text-ink shadow-soft"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Columns2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.splitViewLabel}</span>
              </button>

              <button
                type="button"
                aria-pressed={desktopMode === "expand-phone"}
                onClick={() => setDesktopMode("expand-phone")}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                  desktopMode === "expand-phone"
                    ? "bg-white text-ink shadow-soft"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.expandPhoneLabel}</span>
              </button>
            </div>

            {/* Mobile & Smaller Laptop Drawer Trigger (< 1280px) */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-cobalt px-4 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover xl:hidden"
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {copy.openPhoneLabel} ({messages.length})
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Collapsible Workspace: Balanced 60/40 Split inside max-w-7xl */}
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6"
      >
        {/* Left: Buzurg Suraksha Companion (60% in Split Mode, Full in Focus Mode) */}
        <div
          className={
            desktopMode === "expand-phone"
              ? "animate-panel-left hidden xl:block xl:w-[240px] xl:shrink-0"
              : desktopMode === "split"
                ? "animate-panel-left min-w-0 flex-1 xl:w-[60%] xl:flex-none"
                : "animate-panel-left min-w-0 flex-1"
          }
        >
          <CompanionPanel
            capabilities={capabilities}
            language={language}
            largeText={largeText}
            compact={desktopMode === "expand-phone"}
            isListening={voice.isListening}
            isSpeaking={voice.isSpeaking}
            muted={voice.muted}
            isAnalysing={isAnalysing}
            speechSupported={voice.speechSupported}
            interimTranscript={voice.interimTranscript}
            voiceNotice={voice.voiceNotice}
            lastTranscript={lastTranscript}
            analysis={analysis}
            matchedMessage={matchedMessage}
            consentState={consentState}
            isSubmittingBill={isSubmittingBill}
            historyItems={historyItems}
            ambiguousElectricityNote={ambiguousElectricityNote}
            actionFeedback={actionFeedback}
            onToggleListen={voice.toggleListening}
            onToggleMute={() => voice.setMuted(!voice.muted)}
            onStopSpeaking={voice.stopSpeaking}
            onSubmitQuery={(utterance) => void runAnalysis({ utterance })}
            onReplay={(spokenHindi, urgent) =>
              void voice.speak(spokenHindi, {
                urgent: urgent ?? analysis?.verdict === "DHOKHA",
              })
            }
            onInitiatePayBill={() => {
              if (matchedMessage && analysis) {
                startBillReadback(matchedMessage, analysis);
              }
            }}
            onSubmitBillConsent={(utterance) =>
              void submitBillConsent(utterance)
            }
            onResetBillConsent={() => setConsentState(createInitialConsentState())}
            onEscalateFamily={() => {
              const targetMsg =
                matchedMessage ??
                messages.find((m) => m.id === selectedMessageId) ??
                messages[0];
              void escalateToFamily({
                sourceType: "MESSAGE",
                verdict: analysis?.verdict ?? "PAKKA_NAHI",
                senderLabel: targetMsg?.senderHeader ?? "Unknown Sender",
                originalSnippet:
                  targetMsg?.body ?? lastTranscript ?? "Suspicious alert",
                matchedReasons:
                  analysis?.redFlags.map((f) => f.labelEn) ?? [
                    "Escalated for family verification.",
                  ],
              });
            }}
            onClearHistory={() => setHistoryItems([])}
            onExpandCompanion={() => setDesktopMode("split")}
          />
        </div>

        {/* Right (Desktop >= 1280px): Balanced 40% Phone Frame OR Slim Right Dock */}
        {desktopMode === "focus-companion" ? (
          <aside
            aria-label="Minimized Test Phone Dock"
            className="hidden xl:flex xl:w-[88px] xl:shrink-0 xl:flex-col xl:items-center xl:gap-3 xl:rounded-2xl xl:border xl:border-paper-border xl:bg-white xl:p-3 xl:shadow-soft"
          >
            <button
              type="button"
              onClick={() => setDesktopMode("split")}
              aria-label={copy.openPhoneLabel}
              className="flex min-h-[56px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl bg-cobalt px-2 py-2 text-xs font-bold text-white transition-colors hover:bg-cobalt-hover"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              <span>Phone</span>
            </button>

            <button
              type="button"
              onClick={() => openDockedTab("inbox")}
              aria-label={`Open Inbox (${messages.length} messages)`}
              className="flex min-h-[58px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-paper-border bg-paper-linen px-2 py-2 text-xs font-bold text-ink transition-colors hover:bg-paper-sky"
            >
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
              <span>{messages.length} SMS</span>
            </button>

            <button
              type="button"
              onClick={() => openDockedTab("call")}
              aria-label="Open Scam Call Simulator"
              className="flex min-h-[58px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-scam-border bg-scam-bg px-2 py-2 text-xs font-bold text-scam transition-colors hover:bg-white"
            >
              <PhoneIncoming className="h-5 w-5" aria-hidden="true" />
              <span>Call</span>
            </button>

            <button
              type="button"
              onClick={() => openDockedTab("family")}
              aria-label="Open Family Alert Log"
              className="flex min-h-[58px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-safe-border bg-safe-bg px-2 py-2 text-xs font-bold text-safe transition-colors hover:bg-white"
            >
              <Users className="h-5 w-5" aria-hidden="true" />
              <span>
                Beta{familyAlerts.length > 0 ? ` (${familyAlerts.length})` : ""}
              </span>
            </button>
          </aside>
        ) : (
          <div
            className={
              desktopMode === "expand-phone"
                ? "animate-panel-right hidden min-w-0 flex-1 xl:block"
                : "animate-panel-right hidden xl:block xl:w-[40%] xl:min-w-[380px] xl:shrink-0"
            }
          >
            <div className="sticky top-[88px] flex h-[calc(100dvh-112px)] flex-col overflow-hidden">
              <SimulatedPhone
                messages={messages}
                selectedMessageId={selectedMessageId}
                activeTab={activePhoneTab}
                language={language}
                isExpanded={desktopMode === "expand-phone"}
                familyAlerts={familyAlerts}
                billReceipts={billReceipts}
                unreadFamilyCount={unreadFamilyCount}
                completedTourSteps={completedTourSteps}
                onTriggerTourStep={handleTriggerTourStep}
                onTabChange={handlePhoneTabChange}
                onSelectAndCheck={handleSelectAndCheck}
                onAddCustomMessage={handleAddCustomMessage}
                onScamCallInterrupt={handleScamCallInterrupt}
              />
            </div>
          </div>
        )}
      </main>

      {/* Slide-Over Test Phone Drawer for Smaller Laptops & Mobile (< 1280px) */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Simulated Senior Phone Drawer"
          className="fixed inset-0 z-40 flex justify-end bg-ink/45 xl:hidden"
        >
          <div className="flex h-full w-full max-w-md flex-col bg-paper p-3 shadow-elevated">
            <SimulatedPhone
              messages={messages}
              selectedMessageId={selectedMessageId}
              activeTab={activePhoneTab}
              language={language}
              isExpanded={false}
              isDrawer={true}
              familyAlerts={familyAlerts}
              billReceipts={billReceipts}
              unreadFamilyCount={unreadFamilyCount}
              completedTourSteps={completedTourSteps}
              onTriggerTourStep={handleTriggerTourStep}
              onTabChange={handlePhoneTabChange}
              onSelectAndCheck={handleSelectAndCheck}
              onAddCustomMessage={handleAddCustomMessage}
              onScamCallInterrupt={handleScamCallInterrupt}
              onCloseDrawer={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Full-Screen Red Suraksha Shield on Live Scam-Call Interruption */}
      {activeCallInterrupt && (
        <RedShieldOverlay
          interrupt={activeCallInterrupt}
          language={language}
          onReplayWarning={() => {
            voice.playVerdictCue("DHOKHA");
            void voice.speak(activeCallInterrupt.monitorResult.spokenWarningHi, {
              urgent: true,
            });
          }}
          onEscalateFamily={() => {
            const payload = activeCallInterrupt;
            setActiveCallInterrupt(null);
            void escalateToFamily({
              sourceType: "SCAM_CALL",
              verdict: "DHOKHA",
              senderLabel: `${payload.callerNumber} (${payload.callerLabel})`,
              originalSnippet: payload.transcriptSnippet,
              matchedReasons: payload.monitorResult.matchedTriggers.map(
                (t) => t.labelEn
              ),
            });
          }}
          onDismiss={() => {
            voice.stopSpeaking();
            setActiveCallInterrupt(null);
          }}
        />
      )}
    </div>
  );
}
