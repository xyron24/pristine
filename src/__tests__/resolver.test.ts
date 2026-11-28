import { describe, expect, it } from "vitest";
import { createCustomMessage, SEED_MESSAGES } from "@/data/seedMessages";
import { normalizeUtterance, resolveUtterance } from "@/lib/resolver";

describe("SEED_MESSAGES dataset", () => {
  it("contains all 6 realistic Indian messages including a structured payable MSEDCL bill", () => {
    expect(SEED_MESSAGES).toHaveLength(6);

    const ids = SEED_MESSAGES.map((m) => m.id);
    expect(ids).toEqual([
      "msg-sbi-kyc",
      "msg-bijli-scam",
      "msg-sugar-cure",
      "msg-mseb-bill",
      "msg-epfo-pension",
      "msg-courier-ambig",
    ]);

    const mseb = SEED_MESSAGES.find((m) => m.id === "msg-mseb-bill");
    expect(mseb?.senderHeader).toBe("JX-MSEDCL-S");
    expect(mseb?.billDetails?.amountInr).toBe(1420);
    expect(mseb?.billDetails?.dueDate).toBe("05 Dec 2026");
  });

  it("builds a clean custom message with extracted keywords", () => {
    const custom = createCustomMessage({
      channel: "SMS",
      senderHeader: "+91 99110 22334",
      body: "HDFC Reward points expiring! Claim Rs 5000 at http://bit.ly/hdfc-bonus",
    });

    expect(custom.isCustom).toBe(true);
    expect(custom.keywords).toContain("hdfc");
    expect(custom.keywords).toContain("reward");
  });
});

describe("normalizeUtterance", () => {
  it("normalizes Devanagari Hindi and formatted numbers into canonical tokens", () => {
    const out = normalizeUtterance("यह बिजली वाला 1,420 बिल असली है क्या?");
    expect(out).toContain("bijli");
    expect(out).toContain("1420");
    expect(out).toContain("bill");
    expect(out).toContain("asli");
  });
});

describe("resolveUtterance - inbox message resolution", () => {
  it("resolves fake SBI KYC inquiries across Hinglish, Devanagari, and English", () => {
    const queries = [
      "SBI wala SMS dekho, asli hai kya?",
      "मेरा एसबीआई खाता बंद होने का मैसेज आया है",
      "Check this bank PAN KYC block message",
    ];

    for (const q of queries) {
      const res = resolveUtterance(q);
      expect(res.intent).toBe("CHECK_MESSAGE");
      expect(res.matchedMessageId).toBe("msg-sbi-kyc");
    }
  });

  it("prioritizes the electricity cutoff scam for generic authenticity checks", () => {
    const res = resolveUtterance("Yeh bijli wala message asli hai kya?");
    expect(res.intent).toBe("CHECK_MESSAGE");
    expect(res.matchedMessageId).toBe("msg-bijli-scam");
    expect(res.isAmbiguousElectricityRef).toBe(true);
  });

  it("matches electricity disconnection scam in Devanagari", () => {
    const res = resolveUtterance("आज रात बिजली कटने वाला व्हाट्सएप संदेश सही है क्या?");
    expect(res.intent).toBe("CHECK_MESSAGE");
    expect(res.matchedMessageId).toBe("msg-bijli-scam");
    expect(res.isAmbiguousElectricityRef).toBe(false);
  });

  it("matches genuine MSEDCL bill when amount or due date is mentioned", () => {
    const res = resolveUtterance("MSEDCL ka 1420 wala bill asli hai kya?");
    expect(res.intent).toBe("CHECK_MESSAGE");
    expect(res.matchedMessageId).toBe("msg-mseb-bill");
    expect(res.isAmbiguousElectricityRef).toBe(false);
  });

  it("respects selected MSEDCL bill when senior asks generically about bijli message", () => {
    const res = resolveUtterance("Yeh bijli wala message sahi hai?", SEED_MESSAGES, {
      selectedMessageId: "msg-mseb-bill",
    });
    expect(res.intent).toBe("CHECK_MESSAGE");
    expect(res.matchedMessageId).toBe("msg-mseb-bill");
  });

  it("resolves diabetes cure WhatsApp forward in Hinglish and Devanagari", () => {
    const queries = [
      "Sugar ki dawai wala WhatsApp forward sahi hai kya?",
      "शुगर की दवाई वाला मैसेज सच है क्या? इंसुलिन बंद कर दूँ?",
      "Karela methi diabetes powder message check karo",
    ];

    for (const q of queries) {
      const res = resolveUtterance(q);
      expect(res.intent).toBe("CHECK_MESSAGE");
      expect(res.matchedMessageId).toBe("msg-sugar-cure");
    }
  });

  it("resolves EPFO pension alert in Hinglish and Devanagari", () => {
    const queries = [
      "Meri pension aayi kya EPFO wala message dekho",
      "पेंशन जमा होने वाला मैसेज असली है?",
    ];

    for (const q of queries) {
      const res = resolveUtterance(q);
      expect(res.intent).toBe("CHECK_MESSAGE");
      expect(res.matchedMessageId).toBe("msg-epfo-pension");
    }
  });

  it("resolves ambiguous courier parcel SMS", () => {
    const queries = [
      "Yeh parcel delivery wala SMS sahi hai kya?",
      "कूरियर वाला मैसेज चेक करो",
    ];

    for (const q of queries) {
      const res = resolveUtterance(q);
      expect(res.intent).toBe("CHECK_MESSAGE");
      expect(res.matchedMessageId).toBe("msg-courier-ambig");
    }
  });

  it("resolves relative references using the currently selected message", () => {
    const res = resolveUtterance("Yeh wala message check karo", SEED_MESSAGES, {
      selectedMessageId: "msg-courier-ambig",
    });
    expect(res.intent).toBe("CHECK_MESSAGE");
    expect(res.matchedMessageId).toBe("msg-courier-ambig");
  });

  it("resolves custom judge-added messages dynamically", () => {
    const custom = createCustomMessage({
      channel: "WhatsApp",
      senderHeader: "+91 90000 11223",
      body: "Congratulations! You won KBC Lottery of 25 lakh, call Rana Pratap.",
    });
    const res = resolveUtterance("Yeh KBC lottery wala message asli hai?", [
      ...SEED_MESSAGES,
      custom,
    ]);
    expect(res.intent).toBe("CHECK_MESSAGE");
    expect(res.matchedMessageId).toBe(custom.id);
  });

  it("routes arbitrary spoken scam messages to RAW_QUERY", () => {
    const res = resolveUtterance(
      "Mujhe ek unknown SMS aaya hai ki mera Paytm account block ho jayega aur OTP bhejo"
    );
    expect(res.intent).toBe("RAW_QUERY");
    expect(res.matchedMessageId).toBeNull();
  });

  it("preserves Devanagari speech and routes unrelated Hindi distress queries to RAW_QUERY instead of selected SBI SMS", () => {
    const res = resolveUtterance("मुझे अरविंद परेशान कर रहा है", SEED_MESSAGES, {
      selectedMessageId: "msg-sbi-kyc",
    });
    expect(res.intent).toBe("RAW_QUERY");
    expect(res.matchedMessageId).toBeNull();
    expect(res.normalizedUtterance).toContain("अरविंद");
  });
});

describe("resolveUtterance - action & strict consent intents", () => {
  it("routes electricity bill payment commands strictly to the genuine payable bill", () => {
    const queries = [
      "Bijli ka bill bhar do",
      "बिजली का बिल जमा कर दो",
      "Pay my MSEDCL electricity bill",
      "1420 wala bill pay kar do",
    ];

    for (const q of queries) {
      const res = resolveUtterance(q);
      expect(res.intent).toBe("PAY_BILL");
      expect(res.matchedMessageId).toBe("msg-mseb-bill");
    }
  });

  it("recognizes explicit spoken payment consent only when unambiguous", () => {
    const affirmatives = [
      "Haan, pay kar do",
      "हाँ, भर दो",
      "Yes, pay",
      "Ji haan kar dijiye",
    ];

    for (const q of affirmatives) {
      const res = resolveUtterance(q, SEED_MESSAGES, {
        selectedMessageId: "msg-mseb-bill",
        awaitingBillConsent: true,
      });
      expect(res.intent).toBe("CONFIRM_YES");
    }
  });

  it("cancels safely on deferral, negation, mixed hesitation, or ambiguity during consent", () => {
    const cancellations = [
      "Baad mein",
      "बाद में करेंगे",
      "Nahi, ruko",
      "Haan... nahi baad mein dekhte hain",
      "Shayad kal kar denge",
      "Pata nahi abhi rehne do",
      "Hello kaun bol raha hai",
    ];

    for (const q of cancellations) {
      const res = resolveUtterance(q, SEED_MESSAGES, {
        selectedMessageId: "msg-mseb-bill",
        awaitingBillConsent: true,
      });
      expect(res.intent).toBe("CONFIRM_NO");
    }
  });

  it("recognizes family escalation commands in Hindi, Hinglish, and English", () => {
    const queries = [
      "Bete ko bhej do",
      "बेटे को भेज दो",
      "Rohan ko bata do yeh message",
      "Send this alert to my son",
      "Family ko forward kar do",
    ];

    for (const q of queries) {
      const res = resolveUtterance(q, SEED_MESSAGES, {
        selectedMessageId: "msg-sbi-kyc",
      });
      expect(res.intent).toBe("ESCALATE_FAMILY");
      expect(res.matchedMessageId).toBe("msg-sbi-kyc");
    }
  });

  it("recognizes repeat speech requests", () => {
    const queries = [
      "Dobara sunao",
      "फिर से बोलो समझ नहीं आया",
      "Please repeat that",
    ];

    for (const q of queries) {
      const res = resolveUtterance(q);
      expect(res.intent).toBe("REPEAT_SPEECH");
    }
  });
});
