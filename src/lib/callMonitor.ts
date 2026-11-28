export type CallMonitorStatus = "SAFE" | "WATCHING" | "INTERRUPT_NOW";

export interface CallTriggerMatch {
  id: string;
  weight: number;
  category:
    | "DIGITAL_ARREST"
    | "EXTORTION_TRANSFER"
    | "REMOTE_TAKEOVER"
    | "DISCONNECTION_PANIC";
  labelHi: string;
  labelHinglish: string;
  labelEn: string;
  evidence: string;
}

export interface CallMonitorResult {
  status: CallMonitorStatus;
  riskScore: number;
  matchedTriggers: CallTriggerMatch[];
  headlineHi: string;
  headlineHinglish: string;
  headlineEn: string;
  reasonHi: string;
  reasonHinglish: string;
  reasonEn: string;
  spokenWarningHi: string;
}

interface RuleDefinition {
  id: string;
  category: CallTriggerMatch["category"];
  weight: number;
  pattern: RegExp;
  labelHi: string;
  labelHinglish: string;
  labelEn: string;
}

const DEVANAGARI_CALL_MAP: Array<[RegExp, string]> = [
  [/डिजिटल\s*अरेस्ट/g, " digital arrest "],
  [/साइबर\s*क्राइम/g, " cyber crime "],
  [/टेलीकॉम\s*डिपार्टमेंट|ट्राई/g, " telecom department trai "],
  [/सीबीआई|पुलिस/g, " cbi police "],
  [/आधार/g, " aadhaar "],
  [/इलीगल\s*पार्सल|पार्सल/g, " illegal parcel "],
  [/वारंट/g, " warrant "],
  [/वेरिफिकेशन\s*अकाउंट|ट्रांसफर|पचास\s*हजार/g, " 50000 transfer verification account "],
  [/बिजली\s*कट|बिजली\s*काट/g, " bijli kat jayegi "],
  [/क्विक\s*सपोर्ट/g, " quicksupport "],
  [/एनीडेस्क/g, " anydesk "],
  [/ओटीपी/g, " otp "],
];

const CALL_RULES: RuleDefinition[] = [
  {
    id: "authority-claim",
    category: "DIGITAL_ARREST",
    weight: 28,
    pattern:
      /cyber\s*crime|telecom\s*department|trai\b|cbi\s*(officer|branch|se)|narcotics\s*bureau|customs\s*department/i,
    labelHi: "कॉलर खुद को पुलिस, CBI, साइबर क्राइम या TRAI अधिकारी बता रहा है।",
    labelHinglish: "Caller khud ko Police, CBI, Cyber Crime ya TRAI officer bata raha hai.",
    labelEn: "Caller claims to be Mumbai Cyber Crime, Police, CBI, or TRAI.",
  },
  {
    id: "aadhaar-illegal-parcel",
    category: "DIGITAL_ARREST",
    weight: 42,
    pattern:
      /illegal\s*parcel|aadhaar.*(parcel|seized|drugs|misuse|crime)|fedex.*parcel.*drugs/i,
    labelHi: "आधार कार्ड के नाम पर नकली अवैध पार्सल का डर दिखाया गया है।",
    labelHinglish: "Aadhaar card par illegal parcel pakde jaane ka jhootha dar dikhaya gaya hai.",
    labelEn: "Threatens with a fake illegal parcel seized against your Aadhaar.",
  },
  {
    id: "digital-arrest-warrant",
    category: "DIGITAL_ARREST",
    weight: 65,
    pattern: /digital\s*arrest|arrest\s*warrant|skype\s*(arrest|interrogation)|warrant\s*nikla/i,
    labelHi: "नकली 'डिजिटल अरेस्ट' या गिरफ्तारी वारंट की धमकी दी जा रही है।",
    labelHinglish: "Nakli 'Digital Arrest' ya arrest warrant ki dhamki di ja rahi hai.",
    labelEn: "Threatens a fake 'Digital Arrest' or arrest warrant.",
  },
  {
    id: "extortion-transfer",
    category: "EXTORTION_TRANSFER",
    weight: 65,
    pattern:
      /(50,?000|pachaas\s*hazaar|transfer\s*(kijiye|karo|now)|verification\s*account|rbi\s*safe\s*account|case\s*band\s*karne\s*ke\s*liye.*(pais|rupay|transfer))/i,
    labelHi: "केस बंद करने या वेरिफिकेशन के नाम पर तुरंत पैसे ट्रांसफर करने को कहा जा रहा है।",
    labelHinglish: "Case band karne ya verification account mein turant paise transfer maange ja rahe hain.",
    labelEn: "Demands immediate money transfer to a fake verification account.",
  },
  {
    id: "remote-takeover-call",
    category: "REMOTE_TAKEOVER",
    weight: 65,
    pattern:
      /quicksupport|quick\s*support|anydesk|teamviewer|screen\s*share|9\s*digit\s*code|otp\s*(bata|share|dijiye)/i,
    labelHi: "फोन का नियंत्रण लेने के लिए QuickSupport / AnyDesk ऐप या OTP मांगा जा रहा है।",
    labelHinglish: "Phone ka control lene ke liye QuickSupport / AnyDesk app ya OTP maanga ja raha hai.",
    labelEn: "Pushes QuickSupport/AnyDesk remote access or OTP sharing over the phone.",
  },
  {
    id: "power-disconnection-call",
    category: "DISCONNECTION_PANIC",
    weight: 35,
    pattern:
      /bijli\s*kat\s*jayegi|aaj\s*raat\s*9:?30|power\s*(will\s*be\s*)?disconnect|sim\s*(will\s*be\s*)?block/i,
    labelHi: "आज रात बिजली या सिम बंद करने की घबराहट पैदा की जा रही है।",
    labelHinglish: "Aaj raat bijli ya SIM band karne ki ghabrahat paida ki ja rahi hai.",
    labelEn: "Creates panic with tonight electricity or SIM disconnection threats.",
  },
];

const INTERRUPT_THRESHOLD = 65;

function normalizeCallTranscript(raw: string): string {
  let text = raw.toLowerCase();
  for (const [pattern, replacement] of DEVANAGARI_CALL_MAP) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Evaluates a live rolling transcript window from an incoming phone call.
 * Triggers INTERRUPT_NOW as soon as cumulative scam risk crosses 65 mid-sentence.
 */
export function evaluateCallTranscript(rawTranscript: string): CallMonitorResult {
  const normalized = normalizeCallTranscript(rawTranscript);
  if (!normalized) {
    return {
      status: "SAFE",
      riskScore: 0,
      matchedTriggers: [],
      headlineHi: "कॉल सुरक्षित लग रही है",
      headlineHinglish: "Call Surakshit Lag Rahi Hai",
      headlineEn: "Call Monitoring - No Threat Detected",
      reasonHi: "अभी तक कोई धोखाधड़ी का संकेत नहीं मिला है।",
      reasonHinglish: "Abhi tak koi scam sanket nahi mila hai.",
      reasonEn: "No scam indicators detected so far.",
      spokenWarningHi: "",
    };
  }

  const matchedTriggers: CallTriggerMatch[] = [];
  let riskScore = 0;

  for (const rule of CALL_RULES) {
    const match = normalized.match(rule.pattern);
    if (match) {
      riskScore += rule.weight;
      matchedTriggers.push({
        id: rule.id,
        weight: rule.weight,
        category: rule.category,
        labelHi: rule.labelHi,
        labelHinglish: rule.labelHinglish,
        labelEn: rule.labelEn,
        evidence: match[0],
      });
    }
  }

  const cappedScore = Math.min(100, riskScore);
  const categories = new Set(matchedTriggers.map((t) => t.category));

  if (cappedScore >= INTERRUPT_THRESHOLD) {
    const isRemoteTakeover =
      categories.has("REMOTE_TAKEOVER") && !categories.has("DIGITAL_ARREST");

    if (isRemoteTakeover) {
      return {
        status: "INTERRUPT_NOW",
        riskScore: cappedScore,
        matchedTriggers,
        headlineHi: "रुकिए! यह नकली बिजली कॉल है",
        headlineHinglish: "RUKIYE! YEH NAKLI BIJLI CALL HAI",
        headlineEn: "STOP! FAKE ELECTRICITY SCAM CALL",
        reasonHi:
          "बिजली विभाग कभी फोन पर QuickSupport ऐप डाउनलोड करने या स्क्रीन कोड बताने को नहीं कहता। तुरंत कॉल काट दीजिए।",
        reasonHinglish:
          "Bijli vibhag kabhi phone par QuickSupport app download karne ya code batane ko nahi kehta. Turant call kaat dijiye.",
        reasonEn:
          "Utility companies never ask you to install remote screen-share apps or read codes over the phone. Hang up immediately.",
        spokenWarningHi:
          "रुकिए! यह नकली कॉल है। बिजली विभाग कभी फोन पर कोई ऐप डाउनलोड करने या ओटीपी बताने को नहीं कहता। आपकी बिजली नहीं कटेगी। तुरंत कॉल काट दीजिए।",
      };
    }

    return {
      status: "INTERRUPT_NOW",
      riskScore: cappedScore,
      matchedTriggers,
      headlineHi: "रुकिए! यह नकली कॉल है",
      headlineHinglish: "RUKIYE! YEH NAKLI CALL HAI",
      headlineEn: "STOP! FAKE DIGITAL ARREST SCAM CALL",
      reasonHi:
        "पुलिस, CBI या TRAI फोन पर कभी पैसे नहीं मांगती और 'डिजिटल अरेस्ट' जैसी कोई कानूनी चीज़ नहीं होती। तुरंत कॉल काट दीजिए।",
      reasonHinglish:
        "Police, CBI ya TRAI phone par kabhi paise nahi maangti aur Digital Arrest jaisi koi kanooni cheez nahi hoti. Turant call kaat dijiye.",
      reasonEn:
        "Police, CBI, and TRAI never demand money on phone calls, and 'Digital Arrest' does not exist in Indian law. Hang up immediately.",
      spokenWarningHi:
        "रुकिए! यह नकली कॉल है। पुलिस, सीबीआई या ट्राई फोन पर कभी पैसे नहीं मांगती और डिजिटल अरेस्ट जैसी कोई कानूनी चीज़ नहीं होती। तुरंत कॉल काट दीजिए।",
    };
  }

  if (cappedScore >= 25) {
    return {
      status: "WATCHING",
      riskScore: cappedScore,
      matchedTriggers,
      headlineHi: "सावधान · कॉल की निगरानी जारी है",
      headlineHinglish: "Savdhan - Call Monitor Ho Rahi Hai",
      headlineEn: "Caution - Suspicious Phrase Detected",
      reasonHi:
        matchedTriggers[0]?.labelHi ?? "कॉलर की बात संदिग्ध लग रही है, सुरक्षा गार्ड सुन रहा है।",
      reasonHinglish:
        matchedTriggers[0]?.labelHinglish ??
        "Caller ki baat shaq wali lag rahi hai, guard dhyan se sun raha hai.",
      reasonEn:
        matchedTriggers[0]?.labelEn ??
        "Suspicious phrasing detected; continuing live monitoring.",
      spokenWarningHi: "",
    };
  }

  return {
    status: "SAFE",
    riskScore: cappedScore,
    matchedTriggers,
    headlineHi: "कॉल सुरक्षित लग रही है",
    headlineHinglish: "Call Surakshit Lag Rahi Hai",
    headlineEn: "Call Safe - No Scam Indicators",
    reasonHi: "अभी तक कोई धोखाधड़ी का संकेत नहीं मिला है।",
    reasonHinglish: "Abhi tak koi scam sanket nahi mila hai.",
    reasonEn: "No scam indicators detected on this call.",
    spokenWarningHi: "",
  };
}
