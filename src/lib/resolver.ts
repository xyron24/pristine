import { SEED_MESSAGES } from "@/data/seedMessages";
import type {
  InboxMessage,
  ResolutionResult,
  ResolverContext,
  UserIntent,
} from "@/types/suraksha";

/**
 * Maps common Devanagari Hindi vocabulary to canonical Roman tokens so
 * matching works uniformly across Devanagari, Roman Hinglish, and English.
 */
const DEVANAGARI_TO_TOKENS: Array<[RegExp, string]> = [
  [/बिजली|बत्ती|लाइट/g, " bijli electricity "],
  [/बिल/g, " bill "],
  [/भर\s*दो|भरो|भरना|जमा\s*कर|भुगतान|पे\s*कर|पेमेंट/g, " pay bill bhar do "],
  [/कट|काट|कनेक्शन|बंद/g, " kat cut disconnect band "],
  [/रात/g, " raat tonight "],
  [/एसबीआई|एस\s*बी\s*आई|स्टेट\s*बैंक/g, " sbi bank "],
  [/बैंक|खाता|अकाउंट/g, " bank account khata "],
  [/केवाईसी|पैन/g, " kyc pan "],
  [/ओटीपी/g, " otp "],
  [/शुगर|डायबिटीज|मधुमेह/g, " sugar diabetes "],
  [/दवाई|दवा|गोली|इंसुलिन|पाउडर|करेला|मेथी|डॉक्टर/g, " dawai medicine insulin doctor "],
  [/पेंशन|ईपीएफओ|पीपीओ|जीवन\s*प्रमाण/g, " pension epfo jeevan pramaan "],
  [/पार्सल|कूरियर|डिलीवरी|सामान/g, " parcel courier delivery "],
  [/बेटे|बेटा|बेटी|परिवार|घर\s*वालों|रोहन/g, " beta family rohan "],
  [/भेज\s*दो|भेजो|बता\s*दो|बताओ|शेयर/g, " bhej do send escalate "],
  [/दोबारा|फिर\s*से|एक\s*बार\s*और|सुनाओ|समझ\s*नहीं/g, " dobara repeat sunao "],
  [/हाँ|हां|जी\s*हाँ|जी\s*हां|कर\s*दो|कर\s*दीजिए|ठीक\s*है/g, " haan yes kar do "],
  [/नहीं|नही|मत|बाद\s*में|रुको|रुकिए|कल|रहने\s*दो|छोड़ो|कैंसिल|शायद|पता\s*नहीं/g, " nahi no baad mein ruko cancel "],
  [/असली|सही|सच|नकली|धोखा|फर्जी|चेक|जांच|देखो|देखना/g, " asli nakli scam check "],
  [/यह|ये|इस|ऊपर\s*वाला|अभी\s*जो|नया/g, " yeh this recent "],
  [/व्हाट्सएप|वाट्सएप/g, " whatsapp "],
  [/मैसेज|संदेश|एसएमएस/g, " message sms "],
];

const REPEAT_PATTERNS = [
  /\bdobara\b/,
  /\bphir\s*se\b/,
  /\bfir\s*se\b/,
  /\bek\s*baar\s*aur\b/,
  /\brepeat\b/,
  /\bsunao\b/,
  /\bplay\s*again\b/,
  /\bsamajh\s*nahi\b/,
];

const ESCALATE_PATTERNS = [
  /\b(beta|bete|beti|son|daughter|rohan|family|parivar|ghar\s*wal)\b.*\b(bhej|send|bata|inform|share|alert|forward)\b/,
  /\b(bhej|send|bata|inform|share|alert|forward)\b.*\b(beta|bete|beti|son|daughter|rohan|family|parivar)\b/,
  /\bescalate\b/,
];

const NEGATION_OR_DEFERRAL_PATTERNS = [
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
  /\bnot\s*now\b/,
  /\bno\b/,
  /\bdon'?t\b/,
];

const STRICT_AFFIRMATIVE_PATTERNS = [
  /\b(haan|han|yes|ji\s*haan|ji\s*han|bilkul)\b.*\b(pay|bhar|kar\s*do|kar\s*dijiye|jama|proceed|confirm)\b/,
  /\b(pay|bhar|jama)\s*(kar\s*do|kar\s*dijiye|karo)\b/,
  /\byes\s*,?\s*pay\b/,
  /\bconfirm\s*pay/,
];

const PAY_BILL_PATTERNS = [
  /\bbill\b.*\b(pay|bhar|jama|bhugtan|clear)\b/,
  /\b(pay|bhar|jama|bhugtan)\b.*\bbill\b/,
  /\b1420\b.*\b(pay|bhar|jama|do)\b/,
  /\b(bijli|electricity|mseb|msedcl)\b.*\b(pay|bhar|jama|payment)\b/,
  /\bpay\s*(my|the|this)?\s*(electricity|bijli|mseb|msedcl)?\s*bill\b/,
];

const RELATIVE_REF_PATTERNS = [
  /\b(yeh|ye|is|this|current|selected)\s*(wala|wali)?\s*(message|sms|whatsapp|alert)?\b/,
  /\bupar\s*wala\b/,
  /\babhi\s*(jo\s*)?aaya\b/,
  /\blatest\s*(message|sms)?\b/,
  /\bcheck\s*this\b/,
];

const ELECTRICITY_SCAM_SIGNALS = [
  "kat",
  "cut",
  "disconnect",
  "raat",
  "tonight",
  "930",
  "sharma",
  "quicksupport",
  "whatsapp",
  "dhamki",
  "notice",
];

const ELECTRICITY_BILL_SIGNALS = [
  "1420",
  "due",
  "december",
  "consumer",
  "mahavitaran",
  "pay",
  "bhar",
  "jama",
  "payment",
  "receipt",
];

const STOPWORDS = new Set([
  "yeh",
  "ye",
  "hai",
  "kya",
  "wala",
  "wali",
  "ka",
  "ki",
  "ke",
  "ko",
  "se",
  "mein",
  "me",
  "par",
  "aur",
  "the",
  "is",
  "this",
  "that",
  "for",
  "from",
  "message",
  "sms",
  "check",
  "dekho",
  "dekhna",
  "batao",
  "asli",
  "nakli",
  "sahi",
  "galat",
  "scam",
  "fake",
  "real",
  "safe",
  "please",
  "zara",
  "arey",
  "beta",
  "ji",
  "karo",
  "kar",
  "do",
]);

export function normalizeUtterance(raw: string): string {
  let text = raw.toLowerCase().trim();

  for (const [pattern, replacement] of DEVANAGARI_TO_TOKENS) {
    text = text.replace(pattern, replacement);
  }

  // Normalize time/currency numbers like "9:30" -> "930" and "1,420" -> "1420"
  text = text.replace(/(\d)[,:](\d)/g, "$1$2");

  // Strip punctuation while preserving alphanumeric words
  text = text
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return text;
}

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function tokenize(normalized: string): string[] {
  return normalized
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

const UNSEEDED_ENTITY_HINTS = [
  "paytm",
  "phonepe",
  "gpay",
  "googlepay",
  "hdfc",
  "icici",
  "axis",
  "kotak",
  "pnb",
  "bob",
  "lic",
  "jio",
  "airtel",
  "bsnl",
  "amazon",
  "flipkart",
  "aadhaar",
  "uidai",
  "trai",
  "cbi",
  "police",
  "customs",
  "fedex",
  "kbc",
  "lottery",
];

function hasUnmatchedNamedEntity(
  normalized: string,
  messages: InboxMessage[]
): boolean {
  const mentionedEntities = UNSEEDED_ENTITY_HINTS.filter((entity) =>
    new RegExp(`\\b${entity}\\b`).test(normalized)
  );
  if (mentionedEntities.length === 0) {
    return false;
  }

  // Only treat as unmatched if NONE of the inbox messages (including custom ones)
  // contain the mentioned brand/entity.
  const allMessageBodies = messages
    .map((m) => normalizeUtterance(`${m.senderName} ${m.senderHeader} ${m.body}`))
    .join(" ");

  return mentionedEntities.some(
    (entity) => !new RegExp(`\\b${entity}\\b`).test(allMessageBodies)
  );
}

function scoreMessageMatch(
  normalized: string,
  tokens: string[],
  message: InboxMessage
): number {
  let score = 0;
  const genericScamWords = new Set(["account", "block", "band", "otp", "notice", "link"]);
  const keywordSet = new Set(message.keywords.map((k) => k.toLowerCase()));
  const bodyNorm = normalizeUtterance(
    `${message.senderName} ${message.senderHeader} ${message.body}`
  );

  for (const token of tokens) {
    if (keywordSet.has(token)) {
      score += genericScamWords.has(token) ? 1 : 4;
    } else if (token.length >= 4 && bodyNorm.includes(token)) {
      score += genericScamWords.has(token) ? 1 : 2;
    }
  }

  // Direct high-value entity boosts
  if (message.id === "msg-sbi-kyc" && /\b(sbi|yono|kyc|pan|bank|khata)\b/.test(normalized)) {
    score += 6;
  }
  if (
    message.id === "msg-sugar-cure" &&
    /\b(sugar|diabetes|dawai|insulin|karela|methi|medicine|goli|doctor)\b/.test(normalized)
  ) {
    score += 6;
  }
  if (
    message.id === "msg-epfo-pension" &&
    /\b(pension|epfo|ppo|jeevan|pramaan|14500)\b/.test(normalized)
  ) {
    score += 6;
  }
  if (
    message.id === "msg-courier-ambig" &&
    /\b(parcel|courier|delivery|delhivery|dlhvry|package|track|slot)\b/.test(normalized)
  ) {
    score += 6;
  }
  if (
    (message.id === "msg-bijli-scam" || message.id === "msg-mseb-bill") &&
    /\b(bijli|electricity|light|msedcl|mseb|power)\b/.test(normalized)
  ) {
    score += 5;
  }

  return score;
}

function resolveElectricityPair(
  normalized: string,
  intent: UserIntent,
  messages: InboxMessage[],
  selectedMessageId?: string | null
): { message: InboxMessage | null; reason: string; ambiguous: boolean } {
  const scamMsg = messages.find((m) => m.id === "msg-bijli-scam") ?? null;
  const billMsg = messages.find((m) => m.id === "msg-mseb-bill") ?? null;

  if (!scamMsg && !billMsg) {
    return { message: null, reason: "no-electricity-messages", ambiguous: false };
  }

  // Payment intent always targets the genuine payable bill, never the scam notice
  if (intent === "PAY_BILL" && billMsg) {
    return {
      message: billMsg,
      reason: "pay-bill-targets-genuine-msedcl-bill",
      ambiguous: false,
    };
  }

  const scamSignalHits = ELECTRICITY_SCAM_SIGNALS.filter((sig) =>
    normalized.includes(sig)
  ).length;
  const billSignalHits = ELECTRICITY_BILL_SIGNALS.filter((sig) =>
    normalized.includes(sig)
  ).length;

  if (scamSignalHits > billSignalHits && scamMsg) {
    return {
      message: scamMsg,
      reason: "matched-electricity-disconnection-threat-signals",
      ambiguous: false,
    };
  }

  if (billSignalHits > scamSignalHits && billMsg) {
    return {
      message: billMsg,
      reason: "matched-genuine-electricity-bill-signals",
      ambiguous: false,
    };
  }

  // Respect whichever electricity message the user currently highlighted
  if (selectedMessageId === "msg-mseb-bill" && billMsg) {
    return {
      message: billMsg,
      reason: "disambiguated-by-selected-mseb-bill",
      ambiguous: false,
    };
  }
  if (selectedMessageId === "msg-bijli-scam" && scamMsg) {
    return {
      message: scamMsg,
      reason: "disambiguated-by-selected-bijli-scam",
      ambiguous: false,
    };
  }

  // Default for a generic safety question ("Yeh bijli wala message asli hai kya?")
  // prioritizes inspecting the high-risk disconnection scam while flagging ambiguity.
  if (scamMsg) {
    return {
      message: scamMsg,
      reason: "safety-priority-electricity-scam-check",
      ambiguous: Boolean(billMsg),
    };
  }

  return {
    message: billMsg,
    reason: "fallback-electricity-bill",
    ambiguous: false,
  };
}

function classifyIntent(
  normalized: string,
  context: ResolverContext
): UserIntent {
  if (!normalized) {
    return "CHECK_MESSAGE";
  }

  if (matchesAny(normalized, REPEAT_PATTERNS)) {
    return "REPEAT_SPEECH";
  }

  if (matchesAny(normalized, ESCALATE_PATTERNS)) {
    return "ESCALATE_FAMILY";
  }

  const hasNegation = matchesAny(normalized, NEGATION_OR_DEFERRAL_PATTERNS);
  const hasStrictAffirmative = matchesAny(normalized, STRICT_AFFIRMATIVE_PATTERNS);

  // During bill read-back consent, any negation or hesitation cancels immediately.
  if (context.awaitingBillConsent) {
    if (hasNegation) {
      return "CONFIRM_NO";
    }
    if (
      hasStrictAffirmative ||
      /^(haan|han|yes|ji\s*haan|ji\s*han|kar\s*do|bhar\s*do|pay)$/.test(normalized)
    ) {
      return "CONFIRM_YES";
    }
    // Anything ambiguous during payment consent must cancel safely.
    return "CONFIRM_NO";
  }

  // Outside an active consent prompt, explicit bill payment requests always
  // enter Step 1 (PAY_BILL) rather than jumping to CONFIRM_YES.
  if (matchesAny(normalized, PAY_BILL_PATTERNS)) {
    return "PAY_BILL";
  }

  // Standalone confirmation or cancellation outside active consent gate
  if (
    hasNegation &&
    normalized.split(" ").length <= 5 &&
    !/\b(asli|nakli|check|scam|message|sms)\b/.test(normalized)
  ) {
    return "CONFIRM_NO";
  }

  if (
    hasStrictAffirmative &&
    !hasNegation &&
    !/\b(bijli|electricity|mseb|msedcl|bill|1420)\b/.test(normalized)
  ) {
    return "CONFIRM_YES";
  }

  return "CHECK_MESSAGE";
}

export function resolveUtterance(
  rawUtterance: string,
  messages: InboxMessage[] = SEED_MESSAGES,
  context: ResolverContext = {}
): ResolutionResult {
  const normalized = normalizeUtterance(rawUtterance);
  const intent = classifyIntent(normalized, context);
  const selectedMessage =
    messages.find((m) => m.id === context.selectedMessageId) ?? null;

  // Non-message-lookup intents keep the currently selected message as context
  if (
    intent === "REPEAT_SPEECH" ||
    intent === "ESCALATE_FAMILY" ||
    intent === "CONFIRM_YES" ||
    intent === "CONFIRM_NO"
  ) {
    return {
      intent,
      matchedMessageId: selectedMessage?.id ?? null,
      matchedMessage: selectedMessage,
      confidence: 0.95,
      matchReason: `intent-${intent.toLowerCase()}`,
      normalizedUtterance: normalized,
      isAmbiguousElectricityRef: false,
    };
  }

  // Handle PAY_BILL directly toward a payable bill if one exists
  if (intent === "PAY_BILL") {
    const selectedPayable = selectedMessage?.billDetails ? selectedMessage : null;
    const payableBill =
      selectedPayable ?? messages.find((m) => Boolean(m.billDetails)) ?? null;

    return {
      intent: "PAY_BILL",
      matchedMessageId: payableBill?.id ?? null,
      matchedMessage: payableBill,
      confidence: payableBill ? 0.94 : 0.6,
      matchReason: payableBill
        ? "matched-payable-bill-message"
        : "no-payable-bill-found",
      normalizedUtterance: normalized,
      isAmbiguousElectricityRef: false,
    };
  }

  // Special disambiguation when the senior refers to electricity ("bijli" / "mseb")
  const mentionsElectricity = /\b(bijli|electricity|light|msedcl|mseb|power)\b/.test(
    normalized
  );
  if (mentionsElectricity) {
    const elec = resolveElectricityPair(
      normalized,
      intent,
      messages,
      context.selectedMessageId
    );
    if (elec.message) {
      return {
        intent: "CHECK_MESSAGE",
        matchedMessageId: elec.message.id,
        matchedMessage: elec.message,
        confidence: elec.ambiguous ? 0.82 : 0.94,
        matchReason: elec.reason,
        normalizedUtterance: normalized,
        isAmbiguousElectricityRef: elec.ambiguous,
      };
    }
  }

  // If the senior mentions a specific brand/authority not present anywhere in the inbox
  // (for example Paytm, HDFC, CBI, TRAI), treat it as a direct spoken RAW_QUERY.
  if (hasUnmatchedNamedEntity(normalized, messages)) {
    return {
      intent: "RAW_QUERY",
      matchedMessageId: null,
      matchedMessage: null,
      confidence: 0.9,
      matchReason: "unmatched-named-entity-raw-query",
      normalizedUtterance: normalized,
      isAmbiguousElectricityRef: false,
    };
  }

  // Score every inbox message (including custom judge messages)
  const tokens = tokenize(normalized);
  let bestMessage: InboxMessage | null = null;
  let bestScore = 0;

  for (const msg of messages) {
    const score = scoreMessageMatch(normalized, tokens, msg);
    if (score > bestScore) {
      bestScore = score;
      bestMessage = msg;
    }
  }

  if (bestMessage && bestScore >= 4) {
    return {
      intent: "CHECK_MESSAGE",
      matchedMessageId: bestMessage.id,
      matchedMessage: bestMessage,
      confidence: Math.min(0.98, 0.72 + bestScore * 0.03),
      matchReason: `keyword-score-${bestScore}`,
      normalizedUtterance: normalized,
      isAmbiguousElectricityRef: false,
    };
  }

  // If the utterance sounds like a brand-new message read aloud by the senior
  const wordCount = normalized ? normalized.split(" ").length : 0;
  const looksLikeSpokenMessage =
    wordCount >= 6 &&
    /\b(otp|link|click|http|apk|blocked|arrest|police|cbi|trai|upi|pin|lottery|prize|transfer|rs|rupees|rupaye|paytm|kyc|account)\b/.test(
      normalized
    );

  if (looksLikeSpokenMessage) {
    return {
      intent: "RAW_QUERY",
      matchedMessageId: null,
      matchedMessage: null,
      confidence: 0.86,
      matchReason: "raw-spoken-message-content",
      normalizedUtterance: normalized,
      isAmbiguousElectricityRef: false,
    };
  }

  // Relative reference ("yeh wala message", "upar wala", "check this")
  if (matchesAny(normalized, RELATIVE_REF_PATTERNS)) {
    const fallback = selectedMessage ?? messages[0] ?? null;
    return {
      intent: "CHECK_MESSAGE",
      matchedMessageId: fallback?.id ?? null,
      matchedMessage: fallback,
      confidence: selectedMessage ? 0.9 : 0.72,
      matchReason: selectedMessage
        ? "relative-reference-selected-message"
        : "relative-reference-first-inbox-message",
      normalizedUtterance: normalized,
      isAmbiguousElectricityRef: false,
    };
  }

  // If a message is selected and the query is short/generic, check the selected one
  if (selectedMessage && wordCount <= 5) {
    return {
      intent: "CHECK_MESSAGE",
      matchedMessageId: selectedMessage.id,
      matchedMessage: selectedMessage,
      confidence: 0.75,
      matchReason: "short-query-selected-message",
      normalizedUtterance: normalized,
      isAmbiguousElectricityRef: false,
    };
  }

  // Longer unmatched utterance falls back to RAW_QUERY so Layer 1/2 still inspects it
  if (wordCount >= 5) {
    return {
      intent: "RAW_QUERY",
      matchedMessageId: null,
      matchedMessage: null,
      confidence: 0.7,
      matchReason: "unmatched-long-raw-query",
      normalizedUtterance: normalized,
      isAmbiguousElectricityRef: false,
    };
  }

  const defaultMsg = selectedMessage ?? messages[0] ?? null;
  return {
    intent: "CHECK_MESSAGE",
    matchedMessageId: defaultMsg?.id ?? null,
    matchedMessage: defaultMsg,
    confidence: 0.55,
    matchReason: "fallback-default-message",
    normalizedUtterance: normalized,
    isAmbiguousElectricityRef: false,
  };
}
