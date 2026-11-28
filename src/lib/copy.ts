import type { UiLanguage } from "@/types/suraksha";

export interface UiCopy {
  brandTitle: string;
  brandSubtitle: string;
  speakLabel: string;
  stopLabel: string;
  speakHint: string;
  listeningHint: string;
  analysingLabel: string;
  transcriptLabel: string;
  idlePromptTitle: string;
  idlePromptBody: string;
  replayAudio: string;
  payBillCta: string;
  escalateFamilyCta: string;
  redFlagsTitle: string;
  nextStepTitle: string;
  offlineModeBadge: string;
  liveLlmModeBadge: string;
  focusSeniorLabel: string;
  splitViewLabel: string;
  expandPhoneLabel: string;
  minimizeLabel: string;
  maximizeLabel: string;
  openPhoneLabel: string;
  closePhoneLabel: string;
  tabInbox: string;
  tabCall: string;
  tabFamily: string;
  checkMessageCta: string;
  addCustomMessageCta: string;
  testQueryPlaceholder: string;
  testQuerySubmit: string;
  lastVerdictLabel: string;
  noVerdictYet: string;
  comingInCallTab: string;
  comingInFamilyTab: string;
}

const COPY_MAP: Record<UiLanguage, UiCopy> = {
  hi: {
    brandTitle: "बुज़ुर्ग सुरक्षा",
    brandSubtitle: "आवाज़ से सुरक्षित SMS, कॉल और बिल जांच",
    speakLabel: "बोलिए",
    stopLabel: "रुकिए",
    speakHint: "बोलने के लिए बटन दबाएँ (या Space दबाएँ)",
    listeningHint: "सुन रहा हूँ... रोकने के लिए यही बटन दबाएँ",
    analysingLabel: "संदेश की जांच हो रही है...",
    transcriptLabel: "आपने पूछा",
    idlePromptTitle: "कोई भी संदिग्ध SMS या कॉल जांचें",
    idlePromptBody:
      "बड़ा हरा बटन दबाकर पूछें, या दाईं ओर के फोन में किसी भी संदेश पर टैप करें।",
    replayAudio: "दोबारा सुनिए",
    payBillCta: "बिल भरें (सहमति से)",
    escalateFamilyCta: "बेटे को भेजें",
    redFlagsTitle: "खतरे के संकेत",
    nextStepTitle: "क्या करें",
    offlineModeBadge: "Offline Guard Mode",
    liveLlmModeBadge: "Live LLM + Guard",
    focusSeniorLabel: "सिर्फ साथी",
    splitViewLabel: "दोनों देखें",
    expandPhoneLabel: "बड़ा फोन",
    minimizeLabel: "छोटा करें",
    maximizeLabel: "बड़ा करें",
    openPhoneLabel: "टेस्ट फोन खोलें",
    closePhoneLabel: "बंद करें",
    tabInbox: "संदेश",
    tabCall: "कॉल जांच",
    tabFamily: "परिवार लॉग",
    checkMessageCta: "इस संदेश को जांचें",
    addCustomMessageCta: "नया संदेश जांचें",
    testQueryPlaceholder: "उदाहरण: यह बिजली वाला संदेश असली है क्या?",
    testQuerySubmit: "जांचें",
    lastVerdictLabel: "आखिरी जांच",
    noVerdictYet: "अभी कोई जांच नहीं",
    comingInCallTab:
      "नकली डिजिटल अरेस्ट कॉल इंटरप्टर अगले चरण में सक्रिय होगा।",
    comingInFamilyTab:
      "संदिग्ध संदेश पर 'बेटे को भेजें' दबाते ही परिवार अलर्ट यहाँ दिखाई देगा।",
  },
  hinglish: {
    brandTitle: "Buzurg Suraksha",
    brandSubtitle: "Awaaz se surakshit SMS, call aur bill jaanch",
    speakLabel: "Boliye",
    stopLabel: "Rukiye",
    speakHint: "Bolne ke liye button dabayein (ya Space key)",
    listeningHint: "Sun raha hoon... rokne ke liye yahi button dabayein",
    analysingLabel: "Message ki jaanch ho rahi hai...",
    transcriptLabel: "Aapne poocha",
    idlePromptTitle: "Koi bhi shaq wala SMS ya WhatsApp check karein",
    idlePromptBody:
      "Bada hara button dabakar puchein, ya Test Phone mein kisi bhi message par tap karein.",
    replayAudio: "Dobara Suniye",
    payBillCta: "Bill Pay Karein (Consent Gate)",
    escalateFamilyCta: "Bete ko Bhejo",
    redFlagsTitle: "Khatre ke Sanket",
    nextStepTitle: "Agla Kadam",
    offlineModeBadge: "Offline Guard Mode",
    liveLlmModeBadge: "Live LLM + Guard",
    focusSeniorLabel: "Focus Senior",
    splitViewLabel: "Split View",
    expandPhoneLabel: "Expand Phone",
    minimizeLabel: "Minimize",
    maximizeLabel: "Maximize",
    openPhoneLabel: "Open Test Phone",
    closePhoneLabel: "Close",
    tabInbox: "Inbox",
    tabCall: "Call Test",
    tabFamily: "Family Log",
    checkMessageCta: "Is Message ko Check Karein",
    addCustomMessageCta: "Test Custom Message",
    testQueryPlaceholder: "Jaise: Yeh bijli wala message asli hai kya?",
    testQuerySubmit: "Check",
    lastVerdictLabel: "Last Check",
    noVerdictYet: "Abhi koi check nahi",
    comingInCallTab:
      "Live Digital Arrest scam call interrupter aur Red Shield yahan chalega.",
    comingInFamilyTab:
      "Kisi bhi DHOKHA ya PUCCA NAHI alert par 'Bete ko bhejo' ke baad summary yahan dikhegi.",
  },
  en: {
    brandTitle: "Buzurg Suraksha",
    brandSubtitle: "Voice-first SMS, scam call, and bill safety companion",
    speakLabel: "Speak",
    stopLabel: "Stop",
    speakHint: "Tap to speak in Hindi or Hinglish (or press Space)",
    listeningHint: "Listening... tap the same button again to stop",
    analysingLabel: "Checking message safety...",
    transcriptLabel: "You asked",
    idlePromptTitle: "Check any suspicious SMS, WhatsApp, or bill",
    idlePromptBody:
      "Tap the large green button to ask aloud, or pick any message from the Test Phone to inspect it immediately.",
    replayAudio: "Replay Aloud",
    payBillCta: "Pay Verified Bill",
    escalateFamilyCta: "Send to Family (Beta)",
    redFlagsTitle: "Why This Was Flagged",
    nextStepTitle: "Recommended Next Step",
    offlineModeBadge: "Offline Guard Mode",
    liveLlmModeBadge: "Live LLM + Guard",
    focusSeniorLabel: "Focus Senior",
    splitViewLabel: "Split View",
    expandPhoneLabel: "Expand Phone",
    minimizeLabel: "Minimize",
    maximizeLabel: "Maximize",
    openPhoneLabel: "Open Test Phone",
    closePhoneLabel: "Close",
    tabInbox: "Inbox",
    tabCall: "Call Test",
    tabFamily: "Family Log",
    checkMessageCta: "Check This Message",
    addCustomMessageCta: "Test Custom Message",
    testQueryPlaceholder: "Try: Yeh bijli wala message asli hai kya?",
    testQuerySubmit: "Check",
    lastVerdictLabel: "Last Verdict",
    noVerdictYet: "No check yet",
    comingInCallTab:
      "Live incoming Digital Arrest scam call simulator will run in this tab.",
    comingInFamilyTab:
      "Escalated scam and uncertain alert cards for Rohan (Beta) appear here.",
  },
};

export function getUiCopy(language: UiLanguage): UiCopy {
  return COPY_MAP[language];
}
