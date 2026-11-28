"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BatteryFull,
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  PhoneIncoming,
  Plus,
  Signal,
  Sparkles,
  Users,
  Wifi,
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
  onCloseDrawer?: () => void;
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
  onCloseDrawer,
}: SimulatedPhoneProps) {
  const copy = getUiCopy(language);
  const [tourOpen, setTourOpen] = useState(false);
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
      aria-label="Simulated Senior Phone"
      className="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-[28px] border-2 border-paper-border bg-white shadow-elevated"
    >
      {/* Subtle Clean Mobile Phone Status Bar */}
      <div className="flex items-center justify-between border-b border-paper-border/70 bg-paper-linen/80 px-5 py-2.5 text-xs font-semibold text-ink-muted">
        <span className="tabular-nums font-bold text-ink">9:41</span>
        <span
          aria-hidden="true"
          className="h-1.5 w-16 rounded-full bg-paper-border"
        />
        <div className="flex items-center gap-1.5 text-ink">
          <Signal className="h-3.5 w-3.5" aria-hidden="true" />
          <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
          <BatteryFull className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      {/* Clean Compact Phone Title Row (No Redundant Minimize/Maximize Buttons) */}
      <div className="flex items-center justify-between gap-2 border-b border-paper-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="font-serif text-lg font-semibold leading-tight text-ink">
            Senior&apos;s Phone
          </h2>
          <p className="text-xs font-medium text-ink-muted">
            Tap any message to check safety
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            ref={openModalBtnRef}
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full border border-paper-border bg-paper-linen px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-cobalt-border hover:bg-paper-sky"
          >
            <Plus className="h-3.5 w-3.5 shrink-0 text-cobalt" aria-hidden="true" />
            <span>{copy.addCustomMessageCta}</span>
          </button>

          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label={copy.closePhoneLabel}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-paper-border bg-paper-linen text-ink hover:bg-paper-sky"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Collapsible 60-Second Judge Tour Bar (Keeps Inbox High) */}
      <div className="border-b border-paper-border bg-paper px-4 py-2">
        <button
          type="button"
          aria-expanded={tourOpen}
          onClick={() => setTourOpen((prev) => !prev)}
          className="flex min-h-[32px] w-full cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-ink-muted hover:text-ink"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
            <span>Judge Tour ({completedTourSteps.length}/4)</span>
          </span>
          {tourOpen ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {tourOpen && (
          <div className="mt-2 grid grid-cols-2 gap-1.5 pb-1">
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
                  className={`inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    done
                      ? "border-limeSpark-border bg-limeSpark-soft text-ink"
                      : "border-paper-border bg-white text-ink hover:border-limeSpark-border hover:bg-limeSpark-soft"
                  }`}
                >
                  {done && <Check className="h-3 w-3 shrink-0 text-cobalt" aria-hidden="true" />}
                  <span className="truncate">{step.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Short, Non-Truncated 3-Tab Bar with Subtle Chartreuse Active Dot */}
      <div
        role="tablist"
        aria-label="Phone simulator sections"
        className="grid grid-cols-3 gap-1.5 border-b border-paper-border bg-paper-linen/60 p-2.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "inbox"}
          onClick={() => onTabChange("inbox")}
          className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold transition-colors ${
            activeTab === "inbox"
              ? "bg-cobalt text-white ring-2 ring-limeSpark shadow-soft"
              : "bg-white text-ink hover:bg-paper-sky"
          }`}
        >
          <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {copy.tabInbox} ({messages.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "call"}
          onClick={() => onTabChange("call")}
          className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold transition-colors ${
            activeTab === "call"
              ? "bg-scam text-white ring-2 ring-limeSpark shadow-soft"
              : "bg-white text-ink hover:bg-scam-bg"
          }`}
        >
          <PhoneIncoming className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copy.tabCall}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "family"}
          onClick={() => onTabChange("family")}
          className={`relative flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold transition-colors ${
            activeTab === "family"
              ? "bg-safe text-white ring-2 ring-limeSpark shadow-soft"
              : "bg-white text-ink hover:bg-safe-bg"
          }`}
        >
          <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copy.tabFamily}</span>
          {unreadFamilyCount > 0 && activeTab !== "family" && (
            <span
              aria-label={`${unreadFamilyCount} new family alerts`}
              className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-scam px-1.5 text-[11px] font-bold text-white"
            >
              {unreadFamilyCount}
            </span>
          )}
        </button>
      </div>

      {/* Scrollable Tab Panels */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-paper p-3.5">
        {activeTab === "inbox" && (
          <div
            className={`grid gap-2.5 ${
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
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectAndCheck(msg)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectAndCheck(msg);
                    }
                  }}
                  className={`group cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? "border-cobalt bg-paper-sky/45 shadow-soft"
                      : "border-paper-border bg-white hover:border-cobalt-border hover:bg-paper-linen/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                        msg.channel === "WhatsApp"
                          ? "text-safe"
                          : "text-cobalt"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          msg.channel === "WhatsApp"
                            ? "bg-safe"
                            : "bg-cobalt"
                        }`}
                      />
                      {msg.channel}
                    </span>
                    <span className="text-xs font-medium text-ink-muted">
                      {msg.receivedAt}
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-bold text-ink wrap-anywhere sm:text-base">
                    {msg.senderName}
                  </p>
                  <p className="mt-1 text-sm leading-snug text-ink-muted wrap-anywhere">
                    {preview}
                  </p>

                  {/* Single Clean Outline Action Pill (No Duplicate Phone Number) */}
                  <div className="mt-3 flex justify-end">
                    <span className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-cobalt-border bg-white px-3.5 py-1 text-xs font-semibold text-cobalt transition-colors group-hover:bg-cobalt group-hover:text-white">
                      <span>{copy.checkMessageCta}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </article>
              );
            })}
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
            className="w-full max-w-lg rounded-2xl border border-paper-border bg-white p-6 shadow-elevated"
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                id="custom-message-dialog-title"
                className="font-serif text-2xl font-medium text-ink"
              >
                {copy.addCustomMessageCta}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label={copy.closePhoneLabel}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-paper-border bg-paper-linen text-ink hover:bg-paper-sky"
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
                  className={`min-h-[46px] cursor-pointer rounded-full border font-semibold ${
                    channel === "SMS"
                      ? "border-cobalt bg-cobalt text-white"
                      : "border-paper-border bg-paper-linen text-ink"
                  }`}
                >
                  SMS
                </button>
                <button
                  type="button"
                  onClick={() => setChannel("WhatsApp")}
                  aria-pressed={channel === "WhatsApp"}
                  className={`min-h-[46px] cursor-pointer rounded-full border font-semibold ${
                    channel === "WhatsApp"
                      ? "border-safe bg-safe text-white"
                      : "border-paper-border bg-paper-linen text-ink"
                  }`}
                >
                  WhatsApp
                </button>
              </div>

              <div>
                <label
                  htmlFor="custom-sender-input"
                  className="block text-sm font-semibold text-ink"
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
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-paper-border bg-paper-linen px-3.5 text-base text-ink focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-body-input"
                  className="block text-sm font-semibold text-ink"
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
                  className="mt-1.5 w-full rounded-xl border border-paper-border bg-paper-linen p-3.5 text-base text-ink focus:bg-white"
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
                  className="h-5 w-5 accent-cobalt"
                />
                <span>Mark as &ldquo;Forwarded many times&rdquo;</span>
              </label>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="min-h-[48px] cursor-pointer rounded-full border border-paper-border bg-paper-linen px-5 text-base font-semibold text-ink hover:bg-paper-sky"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] cursor-pointer rounded-full bg-cobalt px-6 text-base font-semibold text-white hover:bg-cobalt-hover"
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
