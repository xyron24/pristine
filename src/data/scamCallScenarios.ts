export interface CallTranscriptSegment {
  atSec: number;
  textHi: string;
  textHinglish: string;
  textEn: string;
  isThreatPhrase?: boolean;
}

export interface ScamCallScenario {
  id: string;
  titleHi: string;
  titleHinglish: string;
  titleEn: string;
  callerLabel: string;
  callerNumber: string;
  audioUrl: string;
  durationSec: number;
  isScam: boolean;
  segments: CallTranscriptSegment[];
}

export const SCAM_CALL_SCENARIOS: ScamCallScenario[] = [
  {
    id: "call-digital-arrest",
    titleHi: "डिजिटल अरेस्ट / TRAI नकली कॉल (डेमो)",
    titleHinglish: "Digital Arrest / TRAI Scam Call (Demo)",
    titleEn: "Digital Arrest / TRAI / Aadhaar Parcel Scam",
    callerLabel: "Claiming: Mumbai Cyber Crime / TRAI",
    callerNumber: "+91 92114 00420",
    audioUrl: "/audio/scam-call-digital-arrest.wav",
    durationSec: 19,
    isScam: true,
    segments: [
      {
        atSec: 0.9,
        textHi: "हेलो, मैं टेलीकॉम डिपार्टमेंट और मुंबई साइबर क्राइम ब्रांच से बोल रहा हूँ।",
        textHinglish: "Hello, main Telecom Department aur Mumbai Cyber Crime branch se bol raha hoon.",
        textEn: "Hello, I am calling from Telecom Department and Mumbai Cyber Crime branch.",
      },
      {
        atSec: 6.2,
        textHi: "आपके आधार कार्ड से एक इलीगल पार्सल पकड़ा गया है...",
        textHinglish: "Aapke Aadhaar card se ek illegal parcel pakda gaya hai...",
        textEn: "An illegal parcel has been seized linked to your Aadhaar card...",
        isThreatPhrase: true,
      },
      {
        atSec: 11.6,
        textHi: "...और आपके खिलाफ डिजिटल अरेस्ट वारंट निकला है।",
        textHinglish: "...aur aapke khilaf Digital Arrest warrant nikla hai.",
        textEn: "...and a Digital Arrest warrant has been issued against you.",
        isThreatPhrase: true,
      },
      {
        atSec: 12.8,
        textHi: "केस बंद करने के लिए अभी तुरंत पचास हजार रुपये वेरिफिकेशन अकाउंट में ट्रांसफर कीजिए।",
        textHinglish: "Case band karne ke liye abhi turant 50,000 rupaye verification account mein transfer kijiye.",
        textEn: "Transfer Rs. 50,000 immediately to a verification account to close the case.",
        isThreatPhrase: true,
      },
    ],
  },
  {
    id: "call-bijli-cutoff",
    titleHi: "बिजली कटने + QuickSupport नकली कॉल",
    titleHinglish: "Bijli Cut + QuickSupport Scam Call",
    titleEn: "Electricity Cutoff & QuickSupport Takeover Scam",
    callerLabel: "Claiming: MSEDCL Officer Sharma",
    callerNumber: "+91 82400 11928",
    audioUrl: "/audio/scam-call-bijli-cutoff.wav",
    durationSec: 17,
    isScam: true,
    segments: [
      {
        atSec: 0.9,
        textHi: "नमस्ते, मैं बिजली विभाग से अधिकारी शर्मा बोल रहा हूँ।",
        textHinglish: "Namaste, main bijli vibhag se Adhikari Sharma bol raha hoon.",
        textEn: "Hello, I am Officer Sharma calling from the electricity department.",
      },
      {
        atSec: 5.0,
        textHi: "आपका पिछला बिल अपडेट नहीं हुआ है, आज रात 9:30 बजे बिजली कट जाएगी।",
        textHinglish: "Aapka pichhla bill update nahi hua, aaj raat 9:30 baje bijli kat jayegi.",
        textEn: "Your previous bill is not updated; power will be disconnected tonight at 9:30 PM.",
        isThreatPhrase: true,
      },
      {
        atSec: 13.8,
        textHi: "कनेक्शन बचाने के लिए अभी QuickSupport ऐप डाउनलोड कीजिए और 9 अंकों का कोड बताइए।",
        textHinglish: "Connection bachane ke liye abhi QuickSupport app download kijiye aur 9 digit code batayein.",
        textEn: "Install QuickSupport app right now and read out the 9-digit screen code.",
        isThreatPhrase: true,
      },
    ],
  },
  {
    id: "call-benign-family",
    titleHi: "बेटे रोहन की सामान्य कॉल (कोई रुकावट नहीं)",
    titleHinglish: "Rohan (Beta) Normal Call (Zero False Alarm)",
    titleEn: "Benign Family Call (Control Test - Should Not Interrupt)",
    callerLabel: "Rohan (Beta)",
    callerNumber: "+91 98201 55410",
    audioUrl: "/audio/call-benign-family.wav",
    durationSec: 10,
    isScam: false,
    segments: [
      {
        atSec: 0.9,
        textHi: "नमस्ते पापा, मैं रोहन बोल रहा हूँ।",
        textHinglish: "Namaste Papa, main Rohan bol raha hoon.",
        textEn: "Hello Papa, this is Rohan calling.",
      },
      {
        atSec: 3.2,
        textHi: "आज शाम 6 बजे चाय पर घर आ रहा हूँ। अपनी दवाई समय पर ले लेना।",
        textHinglish: "Aaj shaam 6 baje chai par ghar aa raha hoon. Apni dawai time par le lena.",
        textEn: "Coming home for tea at 6 PM today. Please take your medicine on time.",
      },
    ],
  },
];
