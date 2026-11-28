import type { InboxMessage, MessageChannel } from "@/types/suraksha";

export const SEED_MESSAGES: InboxMessage[] = [
  {
    id: "msg-sbi-kyc",
    channel: "SMS",
    senderName: "Unknown (+91 98312 44019)",
    senderHeader: "+91 98312 44019",
    receivedAt: "10:14 AM",
    previewHi: "SBI YONO खाता आज रात 8 बजे बंद होने की धमकी + संदिग्ध लिंक",
    previewHinglish: "SBI YONO account aaj 8 PM block hone ki dhamki + bit.ly link",
    previewEn: "Fake SBI YONO PAN-KYC block threat with shortened link and OTP demand",
    body: "Dear Customer, your SBI YONO account will be BLOCKED today at 8 PM due to pending PAN-KYC. Click http://bit.ly/sbi-pan-kyc26 and enter OTP immediately to avoid permanent freeze.",
    keywords: [
      "sbi",
      "yono",
      "bank",
      "khata",
      "account",
      "kyc",
      "pan",
      "block",
      "band",
      "otp",
      "bitly",
    ],
  },
  {
    id: "msg-bijli-scam",
    channel: "WhatsApp",
    senderName: "Unknown (+91 82400 11928)",
    senderHeader: "+91 82400 11928",
    receivedAt: "10:42 AM",
    previewHi: "आज रात 9:30 बजे बिजली काटने की धमकी + QuickSupport ऐप",
    previewHinglish: "Aaj raat 9:30 baje bijli katne ki dhamki + QuickSupport app",
    previewEn: "MSEDCL tonight disconnection threat asking to call a personal number",
    body: "MSEDCL Notice: Aaj raat 9:30 baje aapke ghar ki bijli kat jayegi kyunki pichhla bill update nahi hua. Turant Adhikari Sharma ji ko call karein 8240011928 aur QuickSupport app download karein.",
    keywords: [
      "bijli",
      "light",
      "electricity",
      "msedcl",
      "mseb",
      "power",
      "kat",
      "cut",
      "disconnect",
      "raat",
      "930",
      "sharma",
      "quicksupport",
      "whatsapp",
      "notice",
    ],
  },
  {
    id: "msg-sugar-cure",
    channel: "WhatsApp",
    senderName: "Parivar Group (Forwarded)",
    senderHeader: "Forwarded many times",
    receivedAt: "11:05 AM",
    previewHi: "3 दिन में शुगर 100% खत्म करने का दावा, इंसुलिन बंद करने की सलाह",
    previewHinglish: "3 din mein diabetes 100% khatam karne ka dawa, insulin band karein",
    previewEn: "Viral miracle diabetes cure forward urging seniors to stop insulin",
    body: "AIIMS ke doctor ka chamatkar! Karela aur methi ka yeh powder 3 din mein diabetes 100% jad se khatam karega. Aaj se insulin aur doctor ki goli band kar dein! 10 logon ko zaroor bhejein.",
    isForwardedManyTimes: true,
    keywords: [
      "sugar",
      "diabetes",
      "madhumeh",
      "dawai",
      "medicine",
      "goli",
      "insulin",
      "doctor",
      "aiims",
      "karela",
      "methi",
      "powder",
      "chamatkar",
      "cure",
      "forward",
      "parivar",
      "health",
    ],
  },
  {
    id: "msg-mseb-bill",
    channel: "SMS",
    senderName: "MSEDCL Official",
    senderHeader: "JX-MSEDCL-S",
    receivedAt: "11:28 AM",
    previewHi: "MSEDCL बिजली बिल ₹1,420.00, अंतिम तिथि 05-Dec-2026",
    previewHinglish: "MSEDCL asli bijli bill Rs. 1,420.00, due date 05-Dec-2026",
    previewEn: "Official MSEDCL electricity bill of Rs. 1,420.00 due 05 Dec 2026",
    body: "MSEDCL Bill Alert: Consumer No. 2801944102, Bill of Rs. 1,420.00 for Nov 2026 is due on 05-Dec-2026. Pay via official Mahavitaran app or authorised BBPS centre.",
    keywords: [
      "bijli",
      "electricity",
      "msedcl",
      "mseb",
      "mahavitaran",
      "bill",
      "1420",
      "payment",
      "bhar",
      "pay",
      "consumer",
      "due",
      "december",
    ],
    billDetails: {
      billerName: "MSEDCL (Mahavitaran Electricity)",
      consumerNumber: "2801944102",
      amountInr: 1420,
      dueDate: "05 Dec 2026",
      billingPeriod: "Nov 2026",
      paymentChannelNote: "Verified BBPS Biller (Official DLT Header JX-MSEDCL-S)",
    },
  },
  {
    id: "msg-epfo-pension",
    channel: "SMS",
    senderName: "EPFO Pension Alert",
    senderHeader: "AD-EPFOHO-G",
    receivedAt: "12:02 PM",
    previewHi: "EPFO पेंशन ₹14,500.00 खाते XX4821 में जमा हुई",
    previewHinglish: "EPFO pension Rs. 14,500.00 aapke A/c XX4821 mein credit hui",
    previewEn: "Official EPFO pension credit of Rs. 14,500.00 to account XX4821",
    body: "EPFO: Pension of Rs. 14,500.00 for PPO No. DLCPM0041928 credited to your A/c XX4821 on 28-11-2026. Jeevan Pramaan digital life certificate valid till Nov 2027.",
    keywords: [
      "epfo",
      "pension",
      "ppo",
      "jeevan",
      "pramaan",
      "14500",
      "credited",
      "jama",
      "sarkari",
      "govt",
    ],
  },
  {
    id: "msg-courier-ambig",
    channel: "SMS",
    senderName: "Delivery Alert (VD-DLHVRY)",
    senderHeader: "VD-DLHVRY",
    receivedAt: "12:36 PM",
    previewHi: "पार्सल #DL992810 अधूरे पते के कारण रुका, नया लिंक दिया गया",
    previewHinglish: "Parcel #DL992810 incomplete address, unknown tracking link",
    previewEn: "Ambiguous courier reschedule alert with non-standard tracking domain",
    body: "Your parcel #DL992810 could not be delivered today due to incomplete house number. Reschedule delivery slot at https://dlhvry-slot-india.in/track.",
    keywords: [
      "parcel",
      "courier",
      "delivery",
      "delhivery",
      "dlhvry",
      "package",
      "slot",
      "address",
      "track",
      "saman",
    ],
  },
];

export interface CreateCustomMessageInput {
  channel: MessageChannel;
  senderHeader: string;
  body: string;
  isForwardedManyTimes?: boolean;
}

export function createCustomMessage(
  input: CreateCustomMessageInput
): InboxMessage {
  const cleanSender = input.senderHeader.trim() || "Unknown Sender";
  const cleanBody = input.body.trim();
  const truncated =
    cleanBody.length > 72 ? `${cleanBody.slice(0, 69)}...` : cleanBody;

  const extractedKeywords = Array.from(
    new Set(
      `${cleanSender} ${cleanBody}`
        .toLowerCase()
        .replace(/[^a-z0-9\u0900-\u097f\s]/g, " ")
        .split(/\s+/)
        .filter((token) => token.length >= 3)
    )
  ).slice(0, 18);

  const now = new Date();
  const timeLabel = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return {
    id: `msg-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    channel: input.channel,
    senderName: `${cleanSender} (Custom)`,
    senderHeader: cleanSender,
    receivedAt: timeLabel,
    previewHi: truncated,
    previewHinglish: truncated,
    previewEn: truncated,
    body: cleanBody,
    isForwardedManyTimes: Boolean(input.isForwardedManyTimes),
    keywords: extractedKeywords,
    isCustom: true,
  };
}
