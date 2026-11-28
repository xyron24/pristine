import { normalizeUtterance } from "@/lib/resolver";
import type {
  AnalysisResult,
  BillDetails,
  BillPaymentReceipt,
  InboxMessage,
} from "@/types/suraksha";

export type ConsentPhase =
  | "IDLE"
  | "AWAITING_SPOKEN_CONSENT"
  | "PAID"
  | "CANCELLED";

export interface BillReadbackSession {
  readbackNonce: string;
  messageId: string;
  billDetails: BillDetails;
  readbackSpokenHi: string;
  readbackSummaryHi: string;
  readbackSummaryHinglish: string;
  readbackSummaryEn: string;
  createdAt: string;
}

export interface ConsentEvaluation {
  approved: boolean;
  decision: "APPROVE" | "CANCEL";
  reason: string;
  normalizedUtterance: string;
}

export interface ConsentMachineState {
  phase: ConsentPhase;
  session: BillReadbackSession | null;
  receipt: BillPaymentReceipt | null;
  cancelReason: string | null;
  lastConsentUtterance: string | null;
}

const MIN_ASR_CONFIDENCE = 0.65;

const CANCEL_OR_HESITATION_PATTERNS = [
  /\bnahi\b/,
  /\bnaa?\b/,
  /\bmat\b/,
  /\bbaad\s*mein\b/,
  /\bbaad\s*me\b/,
  /\blater\b/,
  /\bruko\b/,
  /\brukiye\b/,
  /\bwait\b/,
  /\bstop\b/,
  /\bcancel\b/,
  /\brehne\s*do\b/,
  /\bchhod/,
  /\bkal\b/,
  /\bshayad\b/,
  /\bmaybe\b/,
  /\bpata\s*nahi\b/,
  /\bsoch/,
  /\bnot\s*now\b/,
  /\bno\b/,
  /\bdon'?t\b/,
  /\bwrong\b/,
  /\bgalat\b/,
];

const STRICT_CONSENT_PATTERNS = [
  /\b(haan|han|yes|ji\s*haan|ji\s*han|bilkul)\b.*\b(pay|bhar|kar\s*do|kar\s*dijiye|jama|proceed|confirm)\b/,
  /\b(pay|bhar|jama)\s*(kar\s*do|kar\s*dijiye)\b/,
  /\byes\s*,?\s*pay\b/,
  /\bconfirm\s*pay/,
];

export function createInitialConsentState(): ConsentMachineState {
  return {
    phase: "IDLE",
    session: null,
    receipt: null,
    cancelReason: null,
    lastConsentUtterance: null,
  };
}

/**
 * Evaluates a senior's Step 2 spoken response to a bill read-back.
 * Any negation, deferral, hesitation, ambiguity, or low ASR confidence
 * immediately cancels payment with zero side effects.
 */
export function evaluateSpokenConsent(
  rawUtterance: string,
  asrConfidence = 1.0
): ConsentEvaluation {
  const normalized = normalizeUtterance(rawUtterance);

  if (!normalized) {
    return {
      approved: false,
      decision: "CANCEL",
      reason: "Empty or silent response cancels payment safely.",
      normalizedUtterance: normalized,
    };
  }

  if (asrConfidence < MIN_ASR_CONFIDENCE) {
    return {
      approved: false,
      decision: "CANCEL",
      reason: `Speech confidence (${asrConfidence.toFixed(2)}) below safety threshold (${MIN_ASR_CONFIDENCE}).`,
      normalizedUtterance: normalized,
    };
  }

  if (CANCEL_OR_HESITATION_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return {
      approved: false,
      decision: "CANCEL",
      reason: "Cancellation, deferral, or hesitation phrase detected.",
      normalizedUtterance: normalized,
    };
  }

  if (STRICT_CONSENT_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return {
      approved: true,
      decision: "APPROVE",
      reason: "Explicit affirmative payment consent verified.",
      normalizedUtterance: normalized,
    };
  }

  return {
    approved: false,
    decision: "CANCEL",
    reason: "Ambiguous phrase does not meet explicit spoken-consent requirement.",
    normalizedUtterance: normalized,
  };
}

/**
 * Step 1: Creates a read-back session strictly for SURAKSHIT messages with billDetails.
 * Blocks DHOKHA, PUCCA_NAHI, and non-bill messages completely.
 */
export function createBillReadbackSession(
  message: InboxMessage,
  analysis: AnalysisResult
): BillReadbackSession | null {
  if (analysis.verdict !== "SURAKSHIT" || !message.billDetails) {
    return null;
  }

  const { billerName, consumerNumber, amountInr, dueDate } = message.billDetails;
  const formattedAmount = amountInr.toLocaleString("en-IN");
  const nonce = `rb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    readbackNonce: nonce,
    messageId: message.id,
    billDetails: message.billDetails,
    readbackSpokenHi: `ध्यान से सुनिए। यह ${billerName} का असली बिजली बिल है। राशि ${formattedAmount} रुपये है और अंतिम तिथि ${dueDate} है। क्या आप यह बिल भरना चाहते हैं? भरने के लिए साफ बोलिए: हाँ, पे कर दो। रोकने के लिए बोलिए: बाद में।`,
    readbackSummaryHi: `${billerName} · उपभोक्ता संख्या ${consumerNumber} · राशि ₹${formattedAmount} · अंतिम तिथि ${dueDate}`,
    readbackSummaryHinglish: `${billerName} - Consumer No. ${consumerNumber} - Amount Rs. ${formattedAmount} - Due ${dueDate}`,
    readbackSummaryEn: `${billerName} (Consumer ${consumerNumber}): Rs. ${formattedAmount} due on ${dueDate}.`,
    createdAt: new Date().toISOString(),
  };
}

export type ConsentEvent =
  | { type: "START_READBACK"; session: BillReadbackSession }
  | { type: "MARK_PAID"; receipt: BillPaymentReceipt; utterance: string }
  | { type: "CANCEL"; reason: string; utterance?: string }
  | { type: "RESET" };

export function transitionConsentState(
  state: ConsentMachineState,
  event: ConsentEvent
): ConsentMachineState {
  switch (event.type) {
    case "START_READBACK":
      return {
        phase: "AWAITING_SPOKEN_CONSENT",
        session: event.session,
        receipt: null,
        cancelReason: null,
        lastConsentUtterance: null,
      };
    case "MARK_PAID":
      if (state.phase !== "AWAITING_SPOKEN_CONSENT" || !state.session) {
        return state;
      }
      return {
        phase: "PAID",
        session: state.session,
        receipt: event.receipt,
        cancelReason: null,
        lastConsentUtterance: event.utterance,
      };
    case "CANCEL":
      return {
        phase: "CANCELLED",
        session: state.session,
        receipt: null,
        cancelReason: event.reason,
        lastConsentUtterance: event.utterance ?? null,
      };
    case "RESET":
      return createInitialConsentState();
  }
}
