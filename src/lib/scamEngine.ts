import type {
  AnalysisResult,
  BillDetails,
  FlagSeverity,
  InboxMessage,
  MessageChannel,
  RedFlag,
  VerdictLevel,
} from "@/types/suraksha";

export interface AnalysisInput {
  id?: string;
  channel?: MessageChannel;
  senderName?: string;
  senderHeader?: string;
  body: string;
  isForwardedManyTimes?: boolean;
  billDetails?: BillDetails;
}

const OFFICIAL_DOMAIN_ALLOWLIST = [
  "sbi.co.in",
  "onlinesbi.sbi",
  "mahadiscom.in",
  "epfindia.gov.in",
  "uidai.gov.in",
  "delhivery.com",
  "indiapost.gov.in",
  "npci.org.in",
  "rbi.org.in",
  "hdfcbank.com",
  "icicibank.com",
  "axisbank.com",
  "incometax.gov.in",
  "irctc.co.in",
  "bharatbillpay.com",
];

const SHORTENER_DOMAINS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "is.gd",
  "ow.ly",
  "tiny.cc",
  "rebrand.ly",
];

const BRAND_IMPERSONATION_TERMS = [
  "sbi",
  "yono",
  "hdfc",
  "icici",
  "axis",
  "pnb",
  "paytm",
  "phonepe",
  "gpay",
  "epfo",
  "uidai",
  "aadhaar",
  "msedcl",
  "mseb",
  "bescom",
  "bses",
  "trai",
  "cbi",
  "police",
  "cybercrime",
  "incometax",
  "echallan",
];

const SEVERITY_WEIGHT: Record<FlagSeverity, number> = {
  low: 12,
  medium: 25,
  high: 40,
  critical: 65,
};

function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)>"']+|www\.[^\s)>"']+/gi);
  return matches ? Array.from(new Set(matches.map((u) => u.replace(/[.,;!?]+$/, "")))) : [];
}

function extractHostname(rawUrl: string): string | null {
  try {
    const withProto = rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`;
    return new URL(withProto).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function isOfficialDomain(hostname: string): boolean {
  return OFFICIAL_DOMAIN_ALLOWLIST.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );
}

function isShortenerDomain(hostname: string): boolean {
  return SHORTENER_DOMAINS.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );
}

function isOfficialDltHeader(senderHeader: string): boolean {
  // Indian TRAI DLT headers: 2-letter operator/circle prefix + 6-char entity ID + optional -S/-G/-T
  return /^[A-Z]{2}-[A-Z0-9]{4,8}-[SGT]$/i.test(senderHeader.trim());
}

function isPersonalIndianMobile(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return /^(91)?[6-9]\d{9}$/.test(digits);
}

function addFlag(
  flags: RedFlag[],
  seenIds: Set<string>,
  flag: RedFlag
): void {
  if (seenIds.has(flag.id)) {
    return;
  }
  seenIds.add(flag.id);
  flags.push(flag);
}

function composeSafeExplanation(
  input: AnalysisInput,
  hasOfficialDlt: boolean
): {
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
} {
  if (input.billDetails) {
    const { billerName, amountInr, dueDate } = input.billDetails;
    const formattedAmount = amountInr.toLocaleString("en-IN");
    return {
      headlineHi: "सुरक्षित है · असली बिजली बिल",
      headlineHinglish: "Surakshit Hai - Asli Bijli Bill",
      headlineEn: "Safe - Verified Utility Bill",
      spokenHindi: `यह संदेश सुरक्षित है। यह ${billerName} का असली बिल है, जिसकी राशि ${formattedAmount} रुपये है और अंतिम तिथि ${dueDate} है। इसमें कोई संदिग्ध लिंक या ओटीपी नहीं मांगा गया है। अगर आप बिल भरना चाहते हैं, तो बोलिए: बिजली का बिल भर दो।`,
      explanationHi: `यह ${billerName} के आधिकारिक नंबर (${input.senderHeader ?? "DLT Verified"}) से आया असली बिल है। राशि ₹${formattedAmount} और अंतिम तिथि ${dueDate} है।`,
      explanationHinglish: `Yeh ${billerName} ke official header (${input.senderHeader ?? "DLT Verified"}) se aaya asli bill hai. Amount Rs. ${formattedAmount}, due date ${dueDate}. Koi link ya OTP nahi maanga gaya hai.`,
      explanationEn: `Verified bill from ${billerName} (${input.senderHeader ?? "official header"}) for Rs. ${formattedAmount} due ${dueDate}. No suspicious link or OTP requested.`,
      nextStepHi: "आप सुरक्षित रूप से बिल भर सकते हैं, या बाद के लिए रख सकते हैं।",
      nextStepHinglish: "Aap safe tarike se bill pay kar sakte hain, ya baad mein bhar sakte hain.",
      nextStepEn: "You may safely initiate spoken-consent bill payment or pay later.",
    };
  }

  const lower = input.body.toLowerCase();
  if (lower.includes("pension") || lower.includes("epfo")) {
    return {
      headlineHi: "सुरक्षित है · सरकारी पेंशन सूचना",
      headlineHinglish: "Surakshit Hai - Asli EPFO Pension Alert",
      headlineEn: "Safe - Official EPFO Pension Credit",
      spokenHindi:
        "यह संदेश बिल्कुल सुरक्षित है। यह ईपीएफओ के सरकारी नंबर से आई पेंशन जमा होने की सूचना है। इसमें किसी लिंक पर क्लिक करने या ओटीपी देने को नहीं कहा गया है। आपको कुछ करने की जरूरत नहीं है।",
      explanationHi:
        "आधिकारिक सरकारी हेडर (AD-EPFOHO-G) से पेंशन जमा होने की सामान्य सूचना है। कोई लिंक, कॉल या ओटीपी की मांग नहीं है।",
      explanationHinglish:
        "Official government header (AD-EPFOHO-G) se pension credit hone ki jankari hai. Koi link, call ya OTP nahi maanga gaya hai.",
      explanationEn:
        "Informational pension credit notice from verified government header (AD-EPFOHO-G) with zero action pressure.",
      nextStepHi: "निश्चिंत रहें। इस संदेश में आपको कुछ भी करने की आवश्यकता नहीं है।",
      nextStepHinglish: "Chinta mat kijiye. Is message mein aapko kuch karne ki zaroorat nahi hai.",
      nextStepEn: "No action required. This is an informational credit alert.",
    };
  }

  return {
    headlineHi: "सुरक्षित संदेश",
    headlineHinglish: "Surakshit Message",
    headlineEn: "Safe Message",
    spokenHindi:
      "यह संदेश सुरक्षित लग रहा है। इसमें कोई संदिग्ध लिंक, धमकी या ओटीपी की मांग नहीं मिली है। फिर भी कभी किसी को अपना ओटीपी या पिन न बताएं।",
    explanationHi: hasOfficialDlt
      ? `आधिकारिक पंजीकृत हेडर (${input.senderHeader}) से सामान्य सूचना है और कोई धोखाधड़ी का संकेत नहीं मिला।`
      : "इस संदेश में कोई संदिग्ध लिंक, धमकी या पैसे/ओटीपी की मांग नहीं मिली।",
    explanationHinglish: hasOfficialDlt
      ? `Official DLT header (${input.senderHeader}) se aaya samanya sandesh hai, koi scam signal nahi mila.`
      : "Is message mein koi suspicious link, dhamki ya OTP/paise ki maang nahi mili.",
    explanationEn: hasOfficialDlt
      ? `Verified DLT sender (${input.senderHeader}) with no scam, link, or credential red flags.`
      : "No scam urgency, spoofed links, or credential harvesting patterns detected.",
    nextStepHi: "कोई चिंता की बात नहीं है।",
    nextStepHinglish: "Koi chinta ki baat nahi hai.",
    nextStepEn: "No immediate risk detected.",
  };
}

function composeUncertainExplanation(
  input: AnalysisInput,
  flags: RedFlag[]
): {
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
} {
  const lower = input.body.toLowerCase();
  if (lower.includes("parcel") || lower.includes("courier") || lower.includes("delivery")) {
    return {
      headlineHi: "पक्का नहीं · सावधान रहें",
      headlineHinglish: "Pucca Nahi - Savdhan Rahein",
      headlineEn: "Uncertain - Verify Before Clicking",
      spokenHindi:
        "इस संदेश पर अभी भरोसा न करें। यह कूरियर पार्सल के नाम से आया है, लेकिन इसमें दिया गया वेबसाइट लिंक आधिकारिक नहीं लग रहा है। इस लिंक पर क्लिक न करें। पहले अपने बेटे या परिवार से पूछ लीजिए।",
      explanationHi:
        "कूरियर लिंक आधिकारिक कंपनी की वेबसाइट जैसा नहीं है। बिना पुष्टि के लिंक पर क्लिक या पता/कार्ड जानकारी न भरें।",
      explanationHinglish:
        "Courier ka website link official company jaisa nahi lag raha hai. Bina pucche link par click ya details mat bhariye.",
      explanationEn:
        "Plausible courier alert, but the tracking link uses an unverified lookalike domain instead of the official courier site.",
      nextStepHi: "लिंक पर क्लिक न करें। बोलिए: बेटे को भेज दो।",
      nextStepHinglish: "Link par click mat kijiye. Boliye: 'Bete ko bhej do' ya family se confirm karein.",
      nextStepEn: "Do not tap the link. Say 'Bete ko bhej do' to verify with family.",
    };
  }

  const topReasonHi = flags[0]?.labelHi ?? "भेजने वाले की पुष्टि नहीं हो सकी।";
  const topReasonHinglish =
    flags[0]?.labelHinglish ?? "Sender ya link ki pushti nahi ho saki.";
  const topReasonEn =
    flags[0]?.labelEn ?? "Sender authenticity could not be verified.";

  if (input.senderHeader === "Spoken Query" && flags.every((f) => f.id === "unverified-sender-caution")) {
    return {
      headlineHi: "सीधा सवाल सुना गया · पुष्टि करें",
      headlineHinglish: "Aapki Baat Sun Li - Kripya Batayein",
      headlineEn: "Spoken Query Heard - Clarify or Check Inbox",
      spokenHindi:
        "नमस्ते! मैंने आपकी बात सुन ली है। इसमें कोई स्पष्ट बैंक या लिंक धोखाधड़ी का संकेत नहीं मिला। अगर आप किसी SMS या WhatsApp संदेश की जांच करना चाहते हैं, तो उसका नाम बोलिए, जैसे: बिजली वाला संदेश या SBI वाला SMS।",
      explanationHi: `आपने कहा: "${input.body}"। इसमें किसी संदिग्ध लिंक या ओटीपी की मांग नहीं मिली, पर अगर किसी संदेश पर संदेह है तो उसका नाम बताएं या परिवार से पूछें।`,
      explanationHinglish: `Aapne kaha: "${input.body}". Ismein koi direct scam link ya OTP maang nahi mili. Kisi inbox SMS ko check karne ke liye uska naam bolein (jaise SBI, bijli, sugar, pension).`,
      explanationEn: `Heard: "${input.body}". No direct scam link or credential trap detected. Name an inbox alert (SBI, bijli, sugar, pension, parcel) or send to family if unsure.`,
      nextStepHi: "किसी संदेश का नाम बोलें, या 'बेटे को भेज दो' कहें।",
      nextStepHinglish: "Kisi message ka naam bolein (SBI / bijli / pension) ya 'Bete ko bhej do' kahein.",
      nextStepEn: "Ask about a specific SMS/WhatsApp message or tap Send to Family.",
    };
  }

  return {
    headlineHi: "पक्का नहीं · जांच जरूरी है",
    headlineHinglish: "Pucca Nahi - Savdhani Baratein",
    headlineEn: "Uncertain - Caution Advised",
    spokenHindi: `इस संदेश के बारे में पक्का नहीं कहा जा सकता। ${topReasonHi} कृपया किसी लिंक पर क्लिक न करें और पहले परिवार के किसी सदस्य से पूछ लें।`,
    explanationHi: `${topReasonHi} बिना जांचे कोई जानकारी या पैसा न भेजें।`,
    explanationHinglish: `${topReasonHinglish} Bina jaanche koi link na kholein aur paise na bhejein.`,
    explanationEn: `${topReasonEn} Failing toward caution because authenticity is unverified.`,
    nextStepHi: "बोलिए: बेटे को भेज दो, ताकि परिवार इसे जांच सके।",
    nextStepHinglish: "Boliye: 'Bete ko bhej do' taaki parivar ise check kar sake.",
    nextStepEn: "Escalate to family ('Bete ko bhej do') before taking any action.",
  };
}

function composeScamExplanation(
  input: AnalysisInput,
  flags: RedFlag[]
): {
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
} {
  const categories = new Set(flags.map((f) => f.category));
  const lower = input.body.toLowerCase();

  if (categories.has("DIGITAL_ARREST")) {
    return {
      headlineHi: "धोखा है · नकली पुलिस / डिजिटल अरेस्ट",
      headlineHinglish: "DHOKHA HAI - Nakli Digital Arrest Scam",
      headlineEn: "SCAM - Fake Police / Digital Arrest",
      spokenHindi:
        "रुकिए! यह पूरी तरह नकली और धोखे का संदेश है। पुलिस, सीबीआई या ट्राई फोन पर कभी पैसे नहीं मांगती और डिजिटल अरेस्ट जैसी कोई कानूनी चीज़ नहीं होती। कोई पैसा मत भेजिए।",
      explanationHi:
        "पुलिस, CBI, TRAI या कोर्ट कभी WhatsApp या फोन पर 'डिजिटल अरेस्ट' नहीं करते और न ही पैसे ट्रांसफर करने को कहते हैं।",
      explanationHinglish:
        "Police, CBI ya TRAI kabhi phone par Digital Arrest nahi karti aur na hi verification ke liye paise maangti hai.",
      explanationEn:
        "Classic Indian Digital Arrest / authority impersonation extortion pattern. Law enforcement never demands money over phone or chat.",
      nextStepHi: "इस नंबर को ब्लॉक करें और बोलिए: बेटे को भेज दो।",
      nextStepHinglish: "Turant ignore karein, koi paisa na bhejein, aur bolein: 'Bete ko bhej do'.",
      nextStepEn: "Do not pay or respond. Alert family immediately ('Bete ko bhej do').",
    };
  }

  if (categories.has("HEALTH_MISINFO")) {
    return {
      headlineHi: "धोखा है · खतरनाक झूठा स्वास्थ्य संदेश",
      headlineHinglish: "DHOKHA HAI - Jhootha Health Forward",
      headlineEn: "DANGER - Unsafe Health Misinformation",
      spokenHindi:
        "सावधान! यह व्हाट्सएप पर फैलाया गया झूठा संदेश है। तीन दिन में शुगर खत्म होने का दावा गलत है। कृपया अपने डॉक्टर से पूछे बिना इंसुलिन या कोई भी दवाई बंद मत कीजिए।",
      explanationHi:
        "बिना डॉक्टर की सलाह के इंसुलिन या नियमित दवाई बंद करना जानलेवा हो सकता है। यह बार-बार फॉरवर्ड किया गया भ्रामक संदेश है।",
      explanationHinglish:
        "Doctor se pucche bina insulin ya roz ki goli band karna khatarnak hai. Yeh viral fake forward hai, is par bharosa na karein.",
      explanationEn:
        "Dangerous viral health forward promising an instant miracle cure and urging seniors to stop prescribed medication.",
      nextStepHi: "अपनी दवाई जारी रखें। डॉक्टर या परिवार से बात करें।",
      nextStepHinglish: "Apni dawai band mat karein. Is message ko aage forward na karein.",
      nextStepEn: "Keep taking prescribed medicine. Do not forward this message.",
    };
  }

  if (
    categories.has("DISCONNECTION_PANIC") &&
    (lower.includes("bijli") || lower.includes("msedcl") || lower.includes("electricity"))
  ) {
    return {
      headlineHi: "धोखा है · नकली बिजली कटने की धमकी",
      headlineHinglish: "DHOKHA HAI - Nakli Bijli Cut Dhamki",
      headlineEn: "SCAM - Fake Electricity Disconnection",
      spokenHindi:
        "रुकिए! यह नकली संदेश है। आपकी बिजली आज रात नहीं कटेगी। बिजली विभाग कभी निजी मोबाइल नंबर पर कॉल करने या क्विक सपोर्ट जैसा ऐप डाउनलोड करने को नहीं कहता। इस नंबर पर कॉल मत कीजिए।",
      explanationHi:
        "निजी मोबाइल नंबर से आज रात बिजली काटने की धमकी और QuickSupport ऐप डाउनलोड कराना एक जाना-माना ठगी का तरीका है।",
      explanationHinglish:
        "Personal mobile number se aaj raat bijli katne ki dhamki aur QuickSupport screen-share app download karwana 100% scam hai.",
      explanationEn:
        "Fake MSEDCL tonight-disconnection threat from a personal mobile number attempting remote screen takeover via QuickSupport.",
      nextStepHi: "कॉल मत करें और कोई ऐप डाउनलोड न करें। बोलिए: बेटे को भेज दो।",
      nextStepHinglish: "Sharma ji ko call mat karein aur koi app download na karein. Boliye: 'Bete ko bhej do'.",
      nextStepEn: "Do not call the number or install any app. Escalate to family.",
    };
  }

  if (
    lower.includes("sbi") ||
    lower.includes("yono") ||
    lower.includes("kyc") ||
    categories.has("CREDENTIAL_TRAP")
  ) {
    return {
      headlineHi: "धोखा है · नकली बैंक / ओटीपी ठगी",
      headlineHinglish: "DHOKHA HAI - Nakli Bank KYC / OTP Scam",
      headlineEn: "SCAM - Fake Bank KYC & OTP Phishing",
      spokenHindi:
        "रुकिए! यह धोखे का संदेश है। आपका बैंक खाता बंद नहीं हो रहा है। असली बैंक कभी निजी मोबाइल नंबर से छोटा लिंक नहीं भेजता और न ही ओटीपी या पिन मांगता है। इस लिंक पर बिल्कुल क्लिक मत कीजिए।",
      explanationHi:
        "निजी नंबर से खाता बंद होने का डर दिखाकर संदिग्ध लिंक (bit.ly) और OTP या PIN मांगा जा रहा है। यह बैंक खाते से पैसे चुराने की चाल है।",
      explanationHinglish:
        "Personal number se account block hone ka dar dikhakar shortened link aur OTP/PIN maanga ja raha hai. Bank aisa kabhi nahi karta.",
      explanationEn:
        "Impersonates a bank with urgent account-block fear, a shortened/spoofed link, and an OTP/PIN harvesting demand.",
      nextStepHi: "लिंक मत खोलें और OTP किसी को न बताएं। बोलिए: बेटे को भेज दो।",
      nextStepHinglish: "Link par click na karein aur OTP kisi ko na batayein. Boliye: 'Bete ko bhej do'.",
      nextStepEn: "Never tap the link or share OTP/PIN. Send alert to family.",
    };
  }

  const topReasonsHi = flags
    .slice(0, 2)
    .map((f) => f.labelHi)
    .join(" ");
  const topReasonsHinglish = flags
    .slice(0, 2)
    .map((f) => f.labelHinglish)
    .join(" ");
  const topReasonsEn = flags
    .slice(0, 2)
    .map((f) => f.labelEn)
    .join(" ");

  return {
    headlineHi: "धोखा है · इस पर भरोसा न करें",
    headlineHinglish: "DHOKHA HAI - Is Par Bharosa Na Karein",
    headlineEn: "SCAM DETECTED - Do Not Act",
    spokenHindi: `रुकिए! यह धोखे का संदेश है। ${topReasonsHi} कृपया किसी लिंक पर क्लिक न करें, कोई ऐप डाउनलोड न करें और किसी को ओटीपी या पैसा न भेजें।`,
    explanationHi: topReasonsHi || "इस संदेश में धोखाधड़ी के गंभीर संकेत मिले हैं।",
    explanationHinglish:
      topReasonsHinglish || "Is message mein thagi ke gambhir sanket mile hain.",
    explanationEn: topReasonsEn || "Multiple high-risk Indian scam indicators detected.",
    nextStepHi: "संदेश को नजरअंदाज करें और बोलिए: बेटे को भेज दो।",
    nextStepHinglish: "Is message ko ignore karein aur bolein: 'Bete ko bhej do'.",
    nextStepEn: "Ignore the sender and escalate to family ('Bete ko bhej do').",
  };
}

export function hasCriticalDeterministicFlags(result: AnalysisResult): boolean {
  return result.redFlags.some((flag) => flag.severity === "critical");
}

/**
 * Layer 1 deterministic Indian scam and misinformation engine.
 * Runs 100% locally with zero API keys and zero external network calls.
 */
export function analyseWithRuleEngine(input: AnalysisInput): AnalysisResult {
  const body = input.body.trim();
  const lower = body.toLowerCase();
  const senderHeader = (input.senderHeader ?? "").trim();
  const senderName = (input.senderName ?? "").trim();
  const flags: RedFlag[] = [];
  const seenIds = new Set<string>();

  // 0. Direct spoken personal distress, harassment, or threat report
  const distressMatch = body.match(
    /परेशान|तंग\s*कर|धमकी\s*दे|डरा\s*रहा|ब्लैकमेल|pareshan|tang\s*kar|dara\s*raha|harass|bothering|troubling|threatening\s*me|blackmail/i
  );
  if (distressMatch && senderHeader === "Spoken Query") {
    const distressFlag: RedFlag = {
      id: "personal-harassment-distress",
      category: "SUSPICIOUS_SENDER",
      severity: "high",
      labelHi: "आपने किसी व्यक्ति द्वारा परेशान या डराए जाने की बात कही है।",
      labelHinglish: "Aapne kisi vyakti dwara pareshan ya daraye jaane ki baat kahi hai.",
      labelEn: "Senior reported being harassed, pressured, or troubled by someone.",
      evidence: distressMatch[0],
    };
    return {
      verdict: "PUCCA_NAHI",
      confidence: 0.9,
      engineUsed: "offline-guard",
      safetyLockApplied: false,
      headlineHi: "हम आपके साथ हैं · परिवार को बताएं",
      headlineHinglish: "Hum Aapke Saath Hain - Parivar Ko Batayein",
      headlineEn: "Support Needed - Alert Family Now",
      spokenHindi:
        "आप बिल्कुल घबराइए मत। अगर कोई व्यक्ति आपको परेशान या डरा रहा है, तो उसे कोई पैसा या जानकारी मत दीजिए। तुरंत अपने बेटे रोहन को बताइए, या बोलिए: बेटे को भेज दो। आपात स्थिति में 112 या 1930 साइबर हेल्पलाइन पर कॉल कर सकते हैं।",
      explanationHi:
        "यदि कोई व्यक्ति आपको बार-बार कॉल, संदेश या बातचीत से परेशान कर रहा है, तो अकेले बात न करें और तुरंत परिवार को सूचित करें।",
      explanationHinglish:
        "Agar koi vyakti aapko pareshan kar raha hai, to unhe koi paisa ya OTP na dein aur turant parivar ko batayein.",
      explanationEn:
        "Harassment or personal distress reported. Do not share money or personal details; notify a trusted family member immediately (or call 112 / 1930).",
      nextStepHi: "बोलिए 'बेटे को भेज दो' या नीचे 'बेटे को भेजें' बटन दबाएँ।",
      nextStepHinglish: "Boliye 'Bete ko bhej do' ya neeche 'Bete ko Bhejo' button dabayein.",
      nextStepEn: "Tap 'Send to Family' or say 'Bete ko bhej do' to alert Rohan right away.",
      redFlags: [distressFlag],
      canPayBill: false,
      canEscalateFamily: true,
    };
  }

  // 1. Authority / Digital Arrest extortion (Latin + Devanagari)
  const digitalArrestMatch = body.match(
    /digital\s*arrest|cyber\s*crime\s*branch|cbi\s*(officer|case|warrant)|narcotics\s*(dept|department|parcel)|illegal\s*parcel|aadhaar.*(seized|parcel|warrant|arrest)|trai.*(disconnect|block|case|crime)|verification\s*account|डिजिटल\s*अरेस्ट|साइबर\s*क्राइम|गिरफ्तारी\s*वारंट|इलीगल\s*पार्सल/i
  );
  if (digitalArrestMatch) {
    addFlag(flags, seenIds, {
      id: "digital-arrest-extortion",
      category: "DIGITAL_ARREST",
      severity: "critical",
      labelHi: "नकली पुलिस, CBI, TRAI या 'डिजिटल अरेस्ट' की धमकी दी गई है।",
      labelHinglish: "Nakli Police, CBI, TRAI ya Digital Arrest ki dhamki di gayi hai.",
      labelEn: "Fake Digital Arrest or Police/CBI/TRAI legal extortion threat.",
      evidence: digitalArrestMatch[0],
    });
  }

  // 2. Credential, OTP, UPI-PIN-to-receive, or Remote Screen-Share traps (Latin + Devanagari)
  const screenShareMatch = body.match(
    /anydesk|teamviewer|quicksupport|quick\s*support|rustdesk|screen\s*share|एनीडेस्क|क्विक\s*सपोर्ट|स्क्रीन\s*शेयर/i
  );
  if (screenShareMatch) {
    addFlag(flags, seenIds, {
      id: "remote-screen-share",
      category: "CREDENTIAL_TRAP",
      severity: "critical",
      labelHi: "रिमोट स्क्रीन-शेयर ऐप (AnyDesk/QuickSupport) डाउनलोड करने को कहा गया है।",
      labelHinglish: "Screen-share app (AnyDesk / QuickSupport) download karne ko kaha gaya hai.",
      labelEn: "Asks senior to install a remote screen-sharing app to take over phone.",
      evidence: screenShareMatch[0],
    });
  }

  const otpCredentialMatch = body.match(
    /(enter|share|send|bhej|bata|verify|submit|maang|mang)\s*(your\s*)?(otp|cvv|atm\s*pin|mpin|upi\s*pin|password)|(otp|cvv|upi\s*pin|atm\s*pin)\s*(immediately|turant|bhejein|bhejo|required|maang|mang|daal|dal|enter|for\s*(refund|cashback|receive|credit))|(ओटीपी|सीवीवी|यूपीआई\s*पिन|एटीएम\s*पिन|पिन).*(मांग|माँग|भेज|बता|डाल|दे|पूछ)|(मांग|माँग|भेज|बता|डाल).*(ओटीपी|सीवीवी|यूपीआई\s*पिन|एटीएम\s*पिन)/i
  );
  if (otpCredentialMatch) {
    addFlag(flags, seenIds, {
      id: "otp-pin-fishing",
      category: "CREDENTIAL_TRAP",
      severity: "critical",
      labelHi: "संदेश में OTP, CVV या UPI PIN मांगा गया है।",
      labelHinglish: "Message mein OTP, CVV ya UPI PIN maanga gaya hai.",
      labelEn: "Requests sensitive credentials (OTP, CVV, or UPI PIN).",
      evidence: otpCredentialMatch[0],
    });
  }

  // 3. Disconnection / Account Block panic
  const panicMatch = lower.match(
    /(account|khata|sim|card)\s*(will\s*be\s*|ho\s*jayega\s*)?(blocked|suspended|frozen|deactivated|band)|permanent\s*freeze|bijli\s*kat\s*jayegi|electricity\s*(will\s*be\s*)?disconnect|power\s*(will\s*be\s*)?cut\s*(tonight|today)|aaj\s*raat\s*\d|within\s*(2|two|24)\s*hours|pending\s*pan[-\s]*kyc|kyc\s*(expired|suspended|blocked)/i
  );
  if (panicMatch) {
    addFlag(flags, seenIds, {
      id: "urgency-disconnection-panic",
      category: "DISCONNECTION_PANIC",
      severity: "high",
      labelHi: "तुरंत खाता बंद होने या आज रात बिजली कटने का डर दिखाया गया है।",
      labelHinglish: "Turant account block hone ya aaj raat bijli katne ka dar dikhaya gaya hai.",
      labelEn: "Creates artificial urgency with an account block or tonight disconnection threat.",
      evidence: panicMatch[0],
    });
  }

  // 4. URLs, shorteners, .apk files, and brand-spoofing domains
  const urls = extractUrls(body);
  let hasUnverifiedExternalUrl = false;

  const apkMatch = lower.match(/\.apk\b|download\s+apk|install\s+apk/i);
  if (apkMatch) {
    addFlag(flags, seenIds, {
      id: "malicious-apk-file",
      category: "SPOOFED_LINK",
      severity: "critical",
      labelHi: "संदेश में खतरनाक .apk फाइल डाउनलोड करने का लिंक है।",
      labelHinglish: "Message mein khatarnak .apk file install karne ka link hai.",
      labelEn: "Contains a malicious Android .apk installation lure.",
      evidence: apkMatch[0],
    });
  }

  for (const url of urls) {
    const host = extractHostname(url);
    if (!host) {
      continue;
    }

    if (isShortenerDomain(host)) {
      hasUnverifiedExternalUrl = true;
      addFlag(flags, seenIds, {
        id: "shortened-url",
        category: "SPOOFED_LINK",
        severity: "high",
        labelHi: `असली वेबसाइट छिपाने के लिए छोटा लिंक (${host}) इस्तेमाल किया गया है।`,
        labelHinglish: `Asli website chhipane ke liye shortened link (${host}) diya gaya hai.`,
        labelEn: `Uses a URL shortener (${host}) to mask the real destination.`,
        evidence: url,
      });
    } else if (!isOfficialDomain(host)) {
      hasUnverifiedExternalUrl = true;
      const spoofsBrand = BRAND_IMPERSONATION_TERMS.some((brand) =>
        host.includes(brand)
      );
      addFlag(flags, seenIds, {
        id: spoofsBrand ? "spoofed-brand-domain" : "unverified-external-domain",
        category: "SPOOFED_LINK",
        severity: spoofsBrand ? "critical" : "medium",
        labelHi: spoofsBrand
          ? `यह नकली वेबसाइट (${host}) किसी बैंक या सरकारी संस्था की नकल कर रही है।`
          : `संदेश में दिया गया लिंक (${host}) किसी आधिकारिक वेबसाइट से मेल नहीं खाता।`,
        labelHinglish: spoofsBrand
          ? `Yeh nakli website (${host}) bank ya sarkari portal ki nakal kar rahi hai.`
          : `Diya gaya website link (${host}) official company ka nahi lag raha hai.`,
        labelEn: spoofsBrand
          ? `Spoofed lookalike domain (${host}) impersonating a trusted Indian institution.`
          : `Unverified external domain (${host}) not matching official allowlisted sites.`,
        evidence: url,
      });
    }
  }

  // 5. Health misinformation & stop-medication forwards
  const stopMedicineMatch = lower.match(
    /(insulin|doctor\s*ki\s*goli|dawai|bp\s*medicine|blood\s*pressure\s*medicine|tablet|medication)\s*(band\s*kar|chhod|stop)|(band\s*kar\s*dein|stop\s*taking).*(insulin|goli|dawai|medicine|tablet)/i
  );
  if (stopMedicineMatch) {
    addFlag(flags, seenIds, {
      id: "stop-prescribed-medication",
      category: "HEALTH_MISINFO",
      severity: "critical",
      labelHi: "संदेश में डॉक्टर की दवाई या इंसुलिन बंद करने की खतरनाक सलाह दी गई है।",
      labelHinglish: "Message mein doctor ki goli ya insulin band karne ki khatarnak salah di gayi hai.",
      labelEn: "Dangerously urges seniors to stop prescribed medication or insulin.",
      evidence: stopMedicineMatch[0],
    });
  }

  const miracleCureMatch = lower.match(
    /100%\s*(cure|jad\s*se\s*khatam|guaranteed|ilaaj)|chamatkar|miracle\s*cure|3\s*din\s*mein\s*(diabetes|sugar|cancer)|10\s*logon\s*ko\s*(zaroor\s*)?bhej|forward\s*to\s*\d+/i
  );
  if (miracleCureMatch || input.isForwardedManyTimes) {
    addFlag(flags, seenIds, {
      id: "miracle-health-forward",
      category: "HEALTH_MISINFO",
      severity: miracleCureMatch ? "high" : "medium",
      labelHi: "चमत्कारी इलाज का दावा करने वाला वायरल फॉरवर्ड संदेश है।",
      labelHinglish: "Chamatkari ilaaj ka dawa karne wala viral forward message hai.",
      labelEn: "Viral forwarded message making unverified miracle cure claims.",
      evidence: miracleCureMatch?.[0] ?? "Forwarded many times",
    });
  }

  // 6. Lottery / KBC / Refund / Advance-Fee Prize bait
  const lotteryMatch = lower.match(
    /kbc\s*lottery|won\s*(rs\.?|₹)?\s*\d+\s*lakh|lottery\s*winner|claim\s*(your\s*)?(prize|reward|cashback)\s*(now|immediately|at)/i
  );
  if (lotteryMatch) {
    addFlag(flags, seenIds, {
      id: "lottery-prize-bait",
      category: "CREDENTIAL_TRAP",
      severity: /kbc\s*lottery|lottery\s*winner/i.test(lotteryMatch[0])
        ? "critical"
        : "high",
      labelHi: "नकली लॉटरी, इनाम या कैशबैक का लालच दिया गया है।",
      labelHinglish: "Nakli lottery, inaam ya cashback ka laalach diya gaya hai.",
      labelEn: "Classic lottery, KBC prize, or fake reward bait.",
      evidence: lotteryMatch[0],
    });
  }

  const advanceFeeMatch = lower.match(
    /(processing|registration|customs|clearance|verification)\s*(fee|charge).*(receive|claim|release|prize|parcel|transfer)|pay\s*(rs\.?|₹)?\s*\d+.*(processing|registration|receive\s*prize)/i
  );
  if (advanceFeeMatch) {
    addFlag(flags, seenIds, {
      id: "advance-fee-trap",
      category: "CREDENTIAL_TRAP",
      severity: "critical",
      labelHi: "इनाम या पार्सल पाने के बदले पहले पैसे (फीस) भेजने को कहा गया है।",
      labelHinglish: "Inaam ya parcel paane ke badle pehle processing fee bhejne ko kaha gaya hai.",
      labelEn: "Demands an upfront processing or clearance fee to release a fake prize or parcel.",
      evidence: advanceFeeMatch[0],
    });
  }

  // 7. Sender verification: personal 10-digit mobile impersonating an institution vs Official TRAI DLT
  const mentionsInstitution = BRAND_IMPERSONATION_TERMS.some((term) =>
    new RegExp(`\\b${term}\\b`, "i").test(body)
  );
  const personalMobileInBody = body.match(/(?:\+91[\s-]?)?[6-9]\d{9}\b/);
  const hasPersonalSender =
    isPersonalIndianMobile(senderHeader) || isPersonalIndianMobile(senderName);

  if (hasPersonalSender && mentionsInstitution) {
    addFlag(flags, seenIds, {
      id: "personal-number-impersonation",
      category: "SUSPICIOUS_SENDER",
      severity: "high",
      labelHi: `बैंक या विभाग का नाम लेकर निजी मोबाइल नंबर (${senderHeader || senderName}) से संदेश आया है।`,
      labelHinglish: `Bank ya department ka naam lekar personal mobile number (${senderHeader || senderName}) se message bheja gaya hai.`,
      labelEn: `Sent from a personal 10-digit mobile number (${senderHeader || senderName}) while impersonating an institution.`,
      evidence: senderHeader || senderName,
    });
  } else if (
    personalMobileInBody &&
    mentionsInstitution &&
    /call\s*(karein|karo|now|immediately|on)|contact\s*(officer|adhikari|sharma)/i.test(
      lower
    )
  ) {
    addFlag(flags, seenIds, {
      id: "personal-helpline-number",
      category: "SUSPICIOUS_SENDER",
      severity: "high",
      labelHi: `आधिकारिक हेल्पलाइन के बजाय निजी मोबाइल नंबर (${personalMobileInBody[0]}) पर कॉल करने को कहा गया है।`,
      labelHinglish: `Official helpline ke bajaye personal mobile number (${personalMobileInBody[0]}) par call karne ko kaha gaya hai.`,
      labelEn: `Instructs calling a personal mobile number (${personalMobileInBody[0]}) instead of an official helpline.`,
      evidence: personalMobileInBody[0],
    });
  }

  const officialDlt = isOfficialDltHeader(senderHeader);

  // Score calculation
  let riskScore = 0;
  for (const flag of flags) {
    riskScore += SEVERITY_WEIGHT[flag.severity];
  }

  const hasCritical = flags.some((f) => f.severity === "critical");
  const hasHigh = flags.some((f) => f.severity === "high");

  let verdict: VerdictLevel;
  let confidence: number;

  if (hasCritical || riskScore >= 60) {
    verdict = "DHOKHA";
    confidence = Math.min(0.99, 0.84 + Math.min(riskScore, 150) * 0.001);
  } else if (riskScore >= 20 || hasUnverifiedExternalUrl || hasHigh) {
    verdict = "PUCCA_NAHI";
    confidence = Math.min(0.9, 0.72 + riskScore * 0.003);
  } else if (
    officialDlt ||
    Boolean(input.billDetails) ||
    /credited\s*to\s*(your\s*)?a\/c|debited\s*from\s*(your\s*)?a\/c|pnr|irctc|bill\s*of\s*rs\.?/i.test(
      lower
    )
  ) {
    verdict = "SURAKSHIT";
    confidence = officialDlt ? 0.95 : 0.85;
  } else {
    // Fail-toward-caution when there are neither scam triggers nor verifiable trust cues
    verdict = "PUCCA_NAHI";
    confidence = 0.68;
    addFlag(flags, seenIds, {
      id: "unverified-sender-caution",
      category: "SUSPICIOUS_SENDER",
      severity: "low",
      labelHi: "इस संदेश का आधिकारिक स्रोत सत्यापित नहीं हो सका।",
      labelHinglish: "Is message ka official source verify nahi ho saka.",
      labelEn: "No verified official header or trusted institution proof present.",
      evidence: senderHeader || "Unverified input",
    });
  }

  const copy =
    verdict === "DHOKHA"
      ? composeScamExplanation(input, flags)
      : verdict === "PUCCA_NAHI"
        ? composeUncertainExplanation(input, flags)
        : composeSafeExplanation(input, officialDlt);

  return {
    verdict,
    confidence: Number(confidence.toFixed(2)),
    engineUsed: "offline-guard",
    safetyLockApplied: false,
    ...copy,
    redFlags: flags,
    canPayBill: verdict === "SURAKSHIT" && Boolean(input.billDetails),
    canEscalateFamily: verdict !== "SURAKSHIT",
    billDetails: verdict === "SURAKSHIT" ? input.billDetails : undefined,
  };
}

export function analyseInboxMessage(message: InboxMessage): AnalysisResult {
  return analyseWithRuleEngine({
    id: message.id,
    channel: message.channel,
    senderName: message.senderName,
    senderHeader: message.senderHeader,
    body: message.body,
    isForwardedManyTimes: message.isForwardedManyTimes,
    billDetails: message.billDetails,
  });
}
