"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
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
import type { CallInterruptPayload } from "@/components/IncomingCallSimulator";
import { RedShieldOverlay } from "@/components/RedShieldOverlay";
import { SimulatedPhone, type PhoneTab } from "@/components/SimulatedPhone";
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
  InboxMessage,
  UiLanguage,
} from "@/types/suraksha";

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
          voice.playVerdictCue("PUCCA_NAHI");
          return;
        }

        if (data.status === "PAID" && data.receipt) {
          setConsentState((prev) =>
            transitionConsentState(prev, {
              type: "MARK_PAID",
              receipt: data.receipt,
              utterance,
            })
          );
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
        voice.playVerdictCue("PUCCA_NAHI");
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
    [consentState, voice]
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
      voice.playVerdictCue("SURAKSHIT");
      void voice.speak(session.readbackSpokenHi);
    },
    [voice]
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
          setActivePhoneTab("family");
          if (desktopMode === "focus-companion") {
            setDesktopMode("split");
          }
          setActionFeedback(
            "Family escalation requested. Opening Rohan (Beta)'s alert log."
          );
          void voice.speak(
            "Rohan ko alert bhejne ke liye parivar log khol diya gaya hai."
          );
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
      desktopMode,
      messages,
      selectedMessageId,
      startBillReadback,
      submitBillConsent,
      voice,
    ]
  );

  useEffect(() => {
    runAnalysisRef.current = runAnalysis;
  }, [runAnalysis]);

  // Spacebar toggles Speak/Stop; Escape stops voice/audio or closes mobile drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.repeat) {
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
      if (e.code !== "Space") {
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "button" ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      voice.toggleListening();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileDrawerOpen, voice]);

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

  const openDockedTab = (tab: PhoneTab) => {
    setActivePhoneTab(tab);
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
      voice.playVerdictCue("DHOKHA");
      if (payload.monitorResult.spokenWarningHi) {
        void voice.speak(payload.monitorResult.spokenWarningHi, {
          urgent: true,
        });
      }
    },
    [desktopMode, voice]
  );

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      {/* Top Utility Bar: Brand, Language Toggle, Text Scale, Workspace Controls */}
      <header className="sticky top-0 z-30 border-b border-paper-border bg-paper-card/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-safe text-white">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {copy.brandTitle}
              </h1>
              <p className="hidden text-sm font-bold text-ink-muted sm:block">
                {copy.brandSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Segmented Control */}
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex rounded-xl border border-paper-border bg-paper p-1"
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
                  onClick={() => setLanguage(item.id)}
                  className={`min-h-[40px] cursor-pointer rounded-lg px-3 text-sm font-bold transition-colors ${
                    language === item.id
                      ? "bg-ink text-white"
                      : "text-ink hover:bg-paper-linen"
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
              className={`min-h-[48px] cursor-pointer rounded-xl border px-3.5 text-base font-bold transition-colors ${
                largeText
                  ? "border-ink bg-ink text-white"
                  : "border-paper-border bg-paper text-ink hover:bg-paper-linen"
              }`}
            >
              {largeText ? "A+ On" : "A / A+"}
            </button>

            {/* Desktop 3-Mode Layout Switcher (>= 1280px) */}
            <div
              role="group"
              aria-label="Desktop workspace layout"
              className="hidden items-center rounded-xl border border-paper-border bg-paper p-1 xl:inline-flex"
            >
              <button
                type="button"
                aria-pressed={desktopMode === "focus-companion"}
                onClick={() => setDesktopMode("focus-companion")}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-bold transition-colors ${
                  desktopMode === "focus-companion"
                    ? "bg-safe text-white"
                    : "text-ink hover:bg-paper-linen"
                }`}
              >
                <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.focusSeniorLabel}</span>
              </button>

              <button
                type="button"
                aria-pressed={desktopMode === "split"}
                onClick={() => setDesktopMode("split")}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-bold transition-colors ${
                  desktopMode === "split"
                    ? "bg-ink text-white"
                    : "text-ink hover:bg-paper-linen"
                }`}
              >
                <Columns2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.splitViewLabel}</span>
              </button>

              <button
                type="button"
                aria-pressed={desktopMode === "expand-phone"}
                onClick={() => setDesktopMode("expand-phone")}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-bold transition-colors ${
                  desktopMode === "expand-phone"
                    ? "bg-ink text-white"
                    : "text-ink hover:bg-paper-linen"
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
              className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl bg-ink px-4 text-sm font-bold text-white transition-colors hover:bg-ink-muted xl:hidden"
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {copy.openPhoneLabel} ({messages.length})
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Collapsible Workspace */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-6 sm:px-6">
        {/* Left: Buzurg Suraksha Companion (Full or Compact Docked Strip) */}
        <div
          className={
            desktopMode === "expand-phone"
              ? "hidden xl:block xl:w-[240px] xl:shrink-0"
              : "min-w-0 flex-1"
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
            ambiguousElectricityNote={ambiguousElectricityNote}
            actionFeedback={actionFeedback}
            onToggleListen={voice.toggleListening}
            onToggleMute={() => voice.setMuted(!voice.muted)}
            onStopSpeaking={voice.stopSpeaking}
            onSubmitQuery={(utterance) => void runAnalysis({ utterance })}
            onReplay={(spokenHindi) =>
              void voice.speak(spokenHindi, {
                urgent: analysis?.verdict === "DHOKHA",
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
              setActivePhoneTab("family");
              if (desktopMode === "focus-companion") {
                setDesktopMode("split");
              }
              setActionFeedback(
                "Escalation summary prepared for Rohan (Beta)'s Family Alert Log."
              );
            }}
            onMinimizeCompanion={() => setDesktopMode("expand-phone")}
            onExpandCompanion={() => setDesktopMode("split")}
          />
        </div>

        {/* Right (Desktop >= 1280px): Expanded Test Phone OR Slim Right Dock */}
        {desktopMode === "focus-companion" ? (
          <aside
            aria-label="Minimized Test Phone Dock"
            className="hidden xl:flex xl:w-[88px] xl:shrink-0 xl:flex-col xl:items-center xl:gap-3 xl:rounded-2xl xl:border xl:border-paper-border xl:bg-paper-linen xl:p-3 xl:shadow-soft"
          >
            <button
              type="button"
              onClick={() => setDesktopMode("split")}
              aria-label={copy.openPhoneLabel}
              className="flex min-h-[56px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl bg-ink px-2 py-2 text-xs font-bold text-white transition-colors hover:bg-ink-muted"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              <span>Phone</span>
            </button>

            <button
              type="button"
              onClick={() => openDockedTab("inbox")}
              aria-label={`Open Inbox (${messages.length} messages)`}
              className="flex min-h-[58px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-paper-border bg-paper-card px-2 py-2 text-xs font-bold text-ink transition-colors hover:bg-paper"
            >
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
              <span>{messages.length} SMS</span>
            </button>

            <button
              type="button"
              onClick={() => openDockedTab("call")}
              aria-label="Open Scam Call Simulator"
              className="flex min-h-[58px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-scam-border bg-scam-bg px-2 py-2 text-xs font-bold text-scam transition-colors hover:bg-paper-card"
            >
              <PhoneIncoming className="h-5 w-5" aria-hidden="true" />
              <span>Call</span>
            </button>

            <button
              type="button"
              onClick={() => openDockedTab("family")}
              aria-label="Open Family Alert Log"
              className="flex min-h-[58px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-safe-border bg-safe-bg px-2 py-2 text-xs font-bold text-safe transition-colors hover:bg-paper-card"
            >
              <Users className="h-5 w-5" aria-hidden="true" />
              <span>Beta</span>
            </button>
          </aside>
        ) : (
          <div
            className={
              desktopMode === "expand-phone"
                ? "hidden min-w-0 flex-1 xl:block"
                : "hidden xl:block xl:w-[420px] xl:shrink-0"
            }
          >
            <div className="sticky top-[88px] max-h-[calc(100dvh-112px)] overflow-hidden">
              <SimulatedPhone
                messages={messages}
                selectedMessageId={selectedMessageId}
                activeTab={activePhoneTab}
                language={language}
                isExpanded={desktopMode === "expand-phone"}
                familyAlertCount={0}
                onTabChange={setActivePhoneTab}
                onSelectAndCheck={handleSelectAndCheck}
                onAddCustomMessage={handleAddCustomMessage}
                onScamCallInterrupt={handleScamCallInterrupt}
                onMinimize={() => setDesktopMode("focus-companion")}
                onToggleMaximize={() =>
                  setDesktopMode((prev) =>
                    prev === "expand-phone" ? "split" : "expand-phone"
                  )
                }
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
          <div className="h-full w-full max-w-md bg-paper-linen p-3 shadow-elevated">
            <SimulatedPhone
              messages={messages}
              selectedMessageId={selectedMessageId}
              activeTab={activePhoneTab}
              language={language}
              isExpanded={false}
              isDrawer={true}
              familyAlertCount={0}
              onTabChange={setActivePhoneTab}
              onSelectAndCheck={handleSelectAndCheck}
              onAddCustomMessage={handleAddCustomMessage}
              onScamCallInterrupt={handleScamCallInterrupt}
              onMinimize={() => setMobileDrawerOpen(false)}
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
            setActiveCallInterrupt(null);
            setActivePhoneTab("family");
            if (desktopMode === "focus-companion") {
              setDesktopMode("split");
            }
            setActionFeedback(
              `Blocked scam call (${activeCallInterrupt.callerNumber}) queued for Rohan (Beta)'s Family Alert Log.`
            );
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
