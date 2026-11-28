export type UiLanguage = "hi" | "hinglish" | "en";

export type MessageChannel = "SMS" | "WhatsApp";

export type VerdictLevel = "SURAKSHIT" | "PUCCA_NAHI" | "DHOKHA";

export type RiskCategory =
  | "DIGITAL_ARREST"
  | "DISCONNECTION_PANIC"
  | "SPOOFED_LINK"
  | "CREDENTIAL_TRAP"
  | "HEALTH_MISINFO"
  | "SUSPICIOUS_SENDER"
  | "OFFICIAL_DLT";

export type FlagSeverity = "low" | "medium" | "high" | "critical";

export interface RedFlag {
  id: string;
  category: RiskCategory;
  severity: FlagSeverity;
  labelHi: string;
  labelHinglish: string;
  labelEn: string;
  evidence: string;
}

export interface BillDetails {
  billerName: string;
  consumerNumber: string;
  amountInr: number;
  dueDate: string;
  billingPeriod: string;
  paymentChannelNote: string;
}

export interface InboxMessage {
  id: string;
  channel: MessageChannel;
  senderName: string;
  senderHeader: string;
  receivedAt: string;
  previewHi: string;
  previewHinglish: string;
  previewEn: string;
  body: string;
  isForwardedManyTimes?: boolean;
  keywords: string[];
  billDetails?: BillDetails;
  isCustom?: boolean;
}

export type UserIntent =
  | "CHECK_MESSAGE"
  | "PAY_BILL"
  | "CONFIRM_YES"
  | "CONFIRM_NO"
  | "ESCALATE_FAMILY"
  | "REPEAT_SPEECH"
  | "RAW_QUERY";

export interface ResolverContext {
  selectedMessageId?: string | null;
  awaitingBillConsent?: boolean;
  hasActiveVerdict?: boolean;
}

export interface ResolutionResult {
  intent: UserIntent;
  matchedMessageId: string | null;
  matchedMessage: InboxMessage | null;
  confidence: number;
  matchReason: string;
  normalizedUtterance: string;
  isAmbiguousElectricityRef: boolean;
}

export interface AnalysisResult {
  verdict: VerdictLevel;
  confidence: number;
  engineUsed: "offline-guard" | "live-llm";
  safetyLockApplied: boolean;
  headlineHi: string;
  headlineHinglish: string;
  headlineEn: string;
  spokenHindi: string;
  explanationHi: string;
  explanationHinglish: string;
  explanationEn: string;
  nextStepHi: string;
  nextStepHinglish: string;
  nextStepEn: string;
  redFlags: RedFlag[];
  canPayBill: boolean;
  canEscalateFamily: boolean;
  billDetails?: BillDetails;
}

export interface FamilyAlert {
  id: string;
  createdAt: string;
  recipientName: string;
  sourceType: "MESSAGE" | "SCAM_CALL";
  verdict: VerdictLevel;
  senderLabel: string;
  originalSnippet: string;
  summaryHi: string;
  summaryEn: string;
  matchedReasons: string[];
  whatsappShareUrl: string;
  webhookDelivered: boolean;
}

export interface BillPaymentReceipt {
  receiptId: string;
  paidAt: string;
  billerName: string;
  consumerNumber: string;
  amountInr: number;
  dueDate: string;
  consentUtterance: string;
  mode: "DEMO_BBPS_UPI";
}

export type CompanionPhase =
  | "IDLE"
  | "LISTENING"
  | "ANALYSING"
  | "SHOWING_VERDICT"
  | "BILL_READBACK"
  | "BILL_PAID"
  | "SCAM_CALL_SHIELD";
