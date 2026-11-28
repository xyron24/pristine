"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Maximize2,
  MessageSquare,
  Minimize2,
  PhoneIncoming,
  Plus,
  SearchCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { FamilyAlertLog } from "@/components/FamilyAlertLog";
import {
  IncomingCallSimulator,
  type CallInterruptPayload,
} from "@/components/IncomingCallSimulator";
import { createCustomMessage } from "@/data/seedMessages";
import { getUiCopy } from "@/lib/copy";
import type {
  BillPaymentReceipt,
  FamilyAlert,
  InboxMessage,
  MessageChannel,
  UiLanguage,
} from "@/types/suraksha";

export type PhoneTab = "inbox" | "call" | "family";
export type TourStepId = "scam-sms" | "scam-call" | "pay-bill" | "alert-beta";

interface SimulatedPhoneProps {
  messages: InboxMessage[];
  selectedMessageId: string | null;
  activeTab: PhoneTab;
  language: UiLanguage;
  isExpanded: boolean;
  isDrawer?: boolean;
  familyAlerts: FamilyAlert[];
  billReceipts: BillPaymentReceipt[];
  unreadFamilyCount: number;
  completedTourSteps: TourStepId[];
  onTriggerTourStep: (step: TourStepId) => void;
  onTabChange: (tab: PhoneTab) => void;
  onSelectAndCheck: (message: InboxMessage) => void;
  onAddCustomMessage: (message: InboxMessage) => void;
  onScamCallInterrupt: (payload: CallInterruptPayload) => void;
  onMinimize: () => void;
  onToggleMaximize?: () => void;
}

export function SimulatedPhone({
  messages,
  selectedMessageId,
  activeTab,
  language,
  isExpanded,
  isDrawer = false,
  familyAlerts,
  billReceipts,
  unreadFamilyCount,
  completedTourSteps,
  onTriggerTourStep,
  onTabChange,
  onSelectAndCheck,
  onAddCustomMessage,
  onScamCallInterrupt,
  onMinimize,
  onToggleMaximize,
}: SimulatedPhoneProps) {
  const copy = getUiCopy(language);
  const [modalOpen, setModalOpen] = useState(false);
  const [channel, setChannel] = useState<MessageChannel>("SMS");
  const [senderHeader, setSenderHeader] = useState("");
  const [body, setBody] = useState("");
  const [isForwarded, setIsForwarded] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openModalBtnRef = useRef<HTMLButtonElement>(null);
  const modalCardRef = useRef<HTMLDivElement>(null);
  const senderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!modalOpen) {
      return;
    }
    senderInputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalOpen(false);
        openModalBtnRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && modalCardRef.current) {
        const focusables = modalCardRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  const closeModal = () => {
    setModalOpen(false);
    setFormError(null);
    openModalBtnRef.current?.focus();
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 8) {
      setFormError("Please enter a realistic message of at least 8 characters.");
      return;
    }

    const custom = createCustomMessage({
      channel,
      senderHeader: senderHeader.trim() || "+91 98111 22334",
      body: body.trim(),
      isForwardedManyTimes: isForwarded,
    });

    onAddCustomMessage(custom);
    setSenderHeader("");
    setBody("");
    setIsForwarded(false);
    setFormError(null);
    setModalOpen(false);
  };

  return (
    <section
      aria-label="Simulated Senior Phone Testbench"
      className="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-paper-border bg-paper-linen shadow-soft"
    >
      {/* Testbench Header with Minimize & Maximize Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-border px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-ink">
              Senior&apos;s Phone Simulator
            </h2>
            <p className="text-xs font-bold text-ink-muted">
              Judge Testbench · Tap any card to analyse
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isDrawer && onToggleMaximize && (
            <button
              type="button"
              onClick={onToggleMaximize}
              aria-label={isExpanded ? copy.splitViewLabel : copy.maximizeLabel}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-paper-border bg-paper-card px-3 py-1.5 text-sm font-bold text-ink transition-colors hover:bg-paper"
            >
              <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isExpanded ? copy.splitViewLabel : copy.maximizeLabel}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onMinimize}
            aria-label={isDrawer ? copy.closePhoneLabel : copy.minimizeLabel}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-paper-border bg-paper-card px-3 py-1.5 text-sm font-bold text-ink transition-colors hover:bg-paper"
          >
            {isDrawer ? (
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Minimize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isDrawer ? copy.closePhoneLabel : copy.minimizeLabel}</span>
          </button>
        </div>
      </div>

      {/* 60-Second Judge Tour Strip (Keys 1-4) */}
      <div className="border-b border-paper-border bg-paper px-4 py-2.5">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-ink-muted">
          <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-safe" aria-hidden="true" />
            <span>60-Second Judge Tour</span>
          </span>
          <span>{completedTourSteps.length}/4 tried</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4 xl:grid-cols-2">
          {(
            [
              { id: "scam-sms", label: "1. Scam SMS" },
              { id: "scam-call", label: "2. Scam Call" },
              { id: "pay-bill", label: "3. Pay Bill" },
              { id: "alert-beta", label: "4. Alert Beta" },
            ] as const
          ).map((step) => {
            const done = completedTourSteps.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onTriggerTourStep(step.id)}
                className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  done
                    ? "border-safe-border bg-safe-bg text-safe"
                    : "border-paper-border bg-paper-card text-ink hover:bg-paper-linen"
                }`}
              >
                {done && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                <span className="truncate">{step.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Tab Navigation (Icon + Visible Label) */}
      <div
        role="tablist"
        aria-label="Phone simulator sections"
        className="grid grid-cols-3 gap-2 border-b border-paper-border bg-paper-linen/80 p-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "inbox"}
          onClick={() => onTabChange("inbox")}
          className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-2.5 py-2 text-sm font-bold transition-colors ${
            activeTab === "inbox"
              ? "bg-ink text-white shadow-soft"
              : "bg-paper-card text-ink hover:bg-paper"
          }`}
        >
          <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {copy.tabInbox} ({messages.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "call"}
          onClick={() => onTabChange("call")}
          className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-2.5 py-2 text-sm font-bold transition-colors ${
            activeTab === "call"
              ? "bg-scam text-white shadow-soft"
              : "bg-paper-card text-ink hover:bg-paper"
          }`}
        >
          <PhoneIncoming className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{copy.tabCall}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "family"}
          onClick={() => onTabChange("family")}
          className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-2.5 py-2 text-sm font-bold transition-colors ${
            activeTab === "family"
              ? "bg-safe text-white shadow-soft"
              : "bg-paper-card text-ink hover:bg-paper"
          }`}
        >
          <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {copy.tabFamily} ({familyAlerts.length + billReceipts.length})
          </span>
          {unreadFamilyCount > 0 && activeTab !== "family" && (
            <span
              aria-label={`${unreadFamilyCount} new family alerts`}
              className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-scam px-1.5 text-xs font-bold text-white"
            >
              {unreadFamilyCount}
            </span>
          )}
        </button>
      </div>

      {/* Tab Panels */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {activeTab === "inbox" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-ink-muted">
                Pre-loaded Indian SMS &amp; WhatsApp
              </p>
              <button
                ref={openModalBtnRef}
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-paper-border bg-paper-card px-3.5 py-2 text-sm font-bold text-ink transition-colors hover:bg-paper"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.addCustomMessageCta}</span>
              </button>
            </div>

            <div
              className={`grid gap-3 ${
                isExpanded ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
              }`}
            >
              {messages.map((msg) => {
                const isSelected = msg.id === selectedMessageId;
                const preview =
                  language === "hi"
                    ? msg.previewHi
                    : language === "hinglish"
                      ? msg.previewHinglish
                      : msg.previewEn;

                return (
                  <article
                    key={msg.id}
                    className={`rounded-xl border p-4 transition-all ${
                      isSelected
                        ? "border-2 border-ink bg-paper-card shadow-soft"
                        : "border-paper-border bg-paper-card/90 hover:border-ink-muted"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-bold ${
                          msg.channel === "WhatsApp"
                            ? "bg-safe-bg text-safe"
                            : "bg-paper-linen text-ink"
                        }`}
                      >
                        {msg.channel}
                      </span>
                      <span className="text-xs font-bold text-ink-muted">
                        {msg.receivedAt}
                      </span>
                    </div>

                    <p className="mt-2 text-base font-bold text-ink wrap-anywhere">
                      {msg.senderName}
                    </p>
                    <p className="mt-1 text-sm text-ink-muted wrap-anywhere">
                      {preview}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-paper-border/70 pt-3">
                      <code className="max-w-[55%] truncate text-xs font-bold text-ink-muted">
                        {msg.senderHeader}
                      </code>
                      <button
                        type="button"
                        onClick={() => onSelectAndCheck(msg)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-ink-muted"
                      >
                        <SearchCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{copy.checkMessageCta}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "call" && (
          <IncomingCallSimulator
            language={language}
            onScamInterrupt={onScamCallInterrupt}
          />
        )}

        {activeTab === "family" && (
          <FamilyAlertLog
            alerts={familyAlerts}
            receipts={billReceipts}
            language={language}
          />
        )}
      </div>

      {/* Accessible Custom Message Modal (Focus-Managed, Escape-Closeable) */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-message-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
        >
          <div
            ref={modalCardRef}
            className="w-full max-w-lg rounded-2xl border border-paper-border bg-paper-card p-6 shadow-elevated"
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                id="custom-message-dialog-title"
                className="text-xl font-bold text-ink"
              >
                {copy.addCustomMessageCta}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label={copy.closePhoneLabel}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-paper-border bg-paper text-ink hover:bg-paper-linen"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateCustom} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setChannel("SMS")}
                  aria-pressed={channel === "SMS"}
                  className={`min-h-[48px] cursor-pointer rounded-xl border font-bold ${
                    channel === "SMS"
                      ? "border-ink bg-ink text-white"
                      : "border-paper-border bg-paper text-ink"
                  }`}
                >
                  SMS
                </button>
                <button
                  type="button"
                  onClick={() => setChannel("WhatsApp")}
                  aria-pressed={channel === "WhatsApp"}
                  className={`min-h-[48px] cursor-pointer rounded-xl border font-bold ${
                    channel === "WhatsApp"
                      ? "border-safe bg-safe text-white"
                      : "border-paper-border bg-paper text-ink"
                  }`}
                >
                  WhatsApp
                </button>
              </div>

              <div>
                <label
                  htmlFor="custom-sender-input"
                  className="block text-sm font-bold text-ink"
                >
                  Sender Number or DLT Header
                </label>
                <input
                  ref={senderInputRef}
                  id="custom-sender-input"
                  type="text"
                  value={senderHeader}
                  onChange={(e) => setSenderHeader(e.target.value)}
                  placeholder="+91 98111 22334 or AD-HDFCBK-S"
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-paper-border bg-paper px-3.5 text-base text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-body-input"
                  className="block text-sm font-bold text-ink"
                >
                  Message Text
                </label>
                <textarea
                  id="custom-body-input"
                  rows={4}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    if (formError && e.target.value.trim().length >= 8) {
                      setFormError(null);
                    }
                  }}
                  aria-invalid={Boolean(formError)}
                  aria-describedby={formError ? "custom-body-error" : undefined}
                  placeholder="Paste any SMS or WhatsApp message to test Buzurg Suraksha..."
                  className="mt-1.5 w-full rounded-xl border border-paper-border bg-paper p-3.5 text-base text-ink"
                />
                {formError && (
                  <p
                    id="custom-body-error"
                    role="alert"
                    className="mt-1.5 text-sm font-bold text-scam"
                  >
                    {formError}
                  </p>
                )}
              </div>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-base text-ink">
                <input
                  type="checkbox"
                  checked={isForwarded}
                  onChange={(e) => setIsForwarded(e.target.checked)}
                  className="h-5 w-5 accent-ink"
                />
                <span>Mark as &ldquo;Forwarded many times&rdquo;</span>
              </label>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="min-h-[52px] cursor-pointer rounded-xl border border-paper-border bg-paper px-5 text-base font-bold text-ink hover:bg-paper-linen"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[52px] cursor-pointer rounded-xl bg-safe-action px-6 text-base font-bold text-white hover:bg-safe"
                >
                  Add &amp; Check Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
