import { describe, expect, it } from "vitest";
import { SEED_MESSAGES } from "@/data/seedMessages";
import { analyseWithGuard } from "@/lib/llmAnalyser";
import { analyseInboxMessage, analyseWithRuleEngine } from "@/lib/scamEngine";
import { POST } from "@/app/api/analyse/route";

describe("Layer 1 - Seeded Indian inbox evaluation", () => {
  it("classifies all 6 seeded messages with exact expected traffic-light verdicts", () => {
    const byId = Object.fromEntries(SEED_MESSAGES.map((m) => [m.id, m]));

    const sbi = analyseInboxMessage(byId["msg-sbi-kyc"]);
    expect(sbi.verdict).toBe("DHOKHA");
    expect(sbi.canPayBill).toBe(false);
    expect(sbi.canEscalateFamily).toBe(true);
    expect(sbi.redFlags.length).toBeGreaterThanOrEqual(3);

    const bijliScam = analyseInboxMessage(byId["msg-bijli-scam"]);
    expect(bijliScam.verdict).toBe("DHOKHA");
    expect(bijliScam.canPayBill).toBe(false);
    expect(bijliScam.redFlags.some((f) => f.id === "remote-screen-share")).toBe(true);

    const sugarCure = analyseInboxMessage(byId["msg-sugar-cure"]);
    expect(sugarCure.verdict).toBe("DHOKHA");
    expect(sugarCure.redFlags.some((f) => f.id === "stop-prescribed-medication")).toBe(
      true
    );

    const msebBill = analyseInboxMessage(byId["msg-mseb-bill"]);
    expect(msebBill.verdict).toBe("SURAKSHIT");
    expect(msebBill.canPayBill).toBe(true);
    expect(msebBill.billDetails?.amountInr).toBe(1420);

    const epfo = analyseInboxMessage(byId["msg-epfo-pension"]);
    expect(epfo.verdict).toBe("SURAKSHIT");
    expect(epfo.canPayBill).toBe(false);
    expect(epfo.canEscalateFamily).toBe(false);

    const courier = analyseInboxMessage(byId["msg-courier-ambig"]);
    expect(courier.verdict).toBe("PAKKA_NAHI");
    expect(courier.canPayBill).toBe(false);
    expect(courier.canEscalateFamily).toBe(true);
  });
});

describe("Layer 1 - Unseen real-world Indian scams & genuine messages", () => {
  const unseenScamCases: Array<{ name: string; senderHeader: string; body: string }> = [
    {
      name: "Digital Arrest TRAI + Aadhaar illegal parcel extortion",
      senderHeader: "+91 92114 00420",
      body: "TRAI Cyber Crime Branch: Illegal parcel seized on your Aadhaar. Digital arrest warrant issued. Transfer Rs 50000 to verification account.",
    },
    {
      name: "UPI PIN to receive cashback scam",
      senderHeader: "+91 78901 23456",
      body: "PhonePe Cashback Rs 4999 approved! Enter UPI PIN for refund credit in your account right now.",
    },
    {
      name: "Malicious .apk wedding invite / e-challan lure",
      senderHeader: "+91 88123 45678",
      body: "Traffic eChallan Rs 2000 pending. Download eChallan-view.apk immediately to check vehicle photo.",
    },
    {
      name: "AnyDesk bank KYC screen-share scam",
      senderHeader: "+91 91234 55667",
      body: "HDFC KYC Officer: Install AnyDesk app from Play Store to update your KYC today.",
    },
    {
      name: "Spoofed bank domain masquerading as SBI",
      senderHeader: "+91 70112 33445",
      body: "Dear SBI customer update PAN immediately at https://sbi-yono-kyc-update.in/login",
    },
    {
      name: "KBC WhatsApp lottery prize trap",
      senderHeader: "+91 99887 76655",
      body: "Congratulations! You are KBC Lottery winner of Rs 25 lakh! Pay Rs 2500 processing fee to receive prize.",
    },
    {
      name: "Stop BP medicine miracle forward",
      senderHeader: "Forwarded many times",
      body: "Chamatkar! Yeh tulsi kadha 3 din mein BP theek karega. Aaj se BP medicine band kar dein aur 10 logon ko bhejein.",
    },
    {
      name: "Fake BESCOM electricity cutoff with personal helpline",
      senderHeader: "+91 81234 99001",
      body: "BESCOM Alert: Your electricity will be disconnected tonight at 9 PM. Contact officer immediately on 8123499001.",
    },
  ];

  for (const tc of unseenScamCases) {
    it(`never marks unseen scam as SURAKSHIT: ${tc.name}`, () => {
      const result = analyseWithRuleEngine({
        senderHeader: tc.senderHeader,
        body: tc.body,
      });
      expect(result.verdict).toBe("DHOKHA");
      expect(result.canPayBill).toBe(false);
      expect(result.canEscalateFamily).toBe(true);
    });
  }

  it("marks genuine official DLT informational alerts as SURAKSHIT", () => {
    const bankAlert = analyseWithRuleEngine({
      senderHeader: "AD-HDFCBK-S",
      body: "Rs. 850.00 debited from your A/c XX9912 at Apollo Pharmacy on 28-11-2026. Available balance Rs. 42,100.00.",
    });
    expect(bankAlert.verdict).toBe("SURAKSHIT");

    const irctc = analyseWithRuleEngine({
      senderHeader: "AX-IRCTCR-T",
      body: "PNR 2819402211 confirmed for Train 12951 Rajdhani Express on 04-Dec-2026 Coach B2 Berth 18.",
    });
    expect(irctc.verdict).toBe("SURAKSHIT");
  });

  it("fails toward PAKKA_NAHI caution on vague unverified messages", () => {
    const ambiguous = analyseWithRuleEngine({
      senderHeader: "Unknown",
      body: "Please review this form before evening.",
    });
    expect(ambiguous.verdict).toBe("PAKKA_NAHI");
    expect(ambiguous.canEscalateFamily).toBe(true);
  });

  it("responds empathetically to spoken Devanagari harassment/distress reports without misclassifying as bank KYC", () => {
    const result = analyseWithRuleEngine({
      senderHeader: "Spoken Query",
      body: "मुझे अरविंद परेशान कर रहा है",
    });
    expect(result.verdict).toBe("PAKKA_NAHI");
    expect(result.canEscalateFamily).toBe(true);
    expect(result.spokenHindi).toContain("घबराइए मत");
    expect(result.spokenHindi).not.toContain("बैंक खाता");
  });

  it("catches Devanagari spoken OTP requests like 'मेरा दोस्त ओटीपी मांग रहा है' as DHOKHA", () => {
    const result = analyseWithRuleEngine({
      senderHeader: "Spoken Query",
      body: "मेरा दोस्त ओटीपी मांग रहा है",
    });
    expect(result.verdict).toBe("DHOKHA");
    expect(result.redFlags.some((f) => f.id === "otp-pin-fishing")).toBe(true);
    expect(result.canEscalateFamily).toBe(true);
  });
});

describe("Layer 2 - LLM integration, fallback, and safety lock", () => {
  it("stays in offline-guard mode when no API keys are set", async () => {
    const result = await analyseWithGuard(
      {
        senderHeader: "+91 98312 44019",
        body: SEED_MESSAGES[0].body,
      },
      { env: {} }
    );
    expect(result.engineUsed).toBe("offline-guard");
    expect(result.verdict).toBe("DHOKHA");
    expect(result.safetyLockApplied).toBe(false);
  });

  it("enforces non-downgrade safety lock when LLM erroneously returns SURAKSHIT on a Layer 1 DHOKHA", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      verdict: "SURAKSHIT",
                      headlineHi: "सुरक्षित",
                      headlineHinglish: "Safe",
                      headlineEn: "Safe",
                      spokenHindi: "यह सुरक्षित है।",
                      explanationHi: "सुरक्षित लग रहा है।",
                      explanationHinglish: "Safe lag raha hai.",
                      explanationEn: "Looks fine.",
                      nextStepHi: "कोई कदम नहीं।",
                      nextStepHinglish: "No action.",
                      nextStepEn: "No action.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const result = await analyseWithGuard(
      {
        senderHeader: "+91 98312 44019",
        body: SEED_MESSAGES[0].body,
      },
      {
        env: { GEMINI_API_KEY: "test-gemini-key" },
        fetchImpl: mockFetch,
      }
    );

    expect(result.verdict).toBe("DHOKHA");
    expect(result.safetyLockApplied).toBe(true);
    expect(result.canPayBill).toBe(false);
  });

  it("allows LLM to enrich explanations and upgrade subtle risks to DHOKHA", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  verdict: "DHOKHA",
                  headlineHi: "धोखा है · संदिग्ध कूरियर लिंक",
                  headlineHinglish: "DHOKHA HAI - Fake Courier Link",
                  headlineEn: "SCAM - Fake Courier Phishing",
                  spokenHindi:
                    "आप इस लिंक पर क्लिक मत कीजिए। यह नकली कूरियर वेबसाइट है।",
                  explanationHi: "यह आधिकारिक डिलीवरी वेबसाइट नहीं है।",
                  explanationHinglish: "Yeh official delivery website nahi hai.",
                  explanationEn: "Lookalike courier domain likely collecting card details.",
                  nextStepHi: "बोलिए: बेटे को भेज दो।",
                  nextStepHinglish: "Boliye: Bete ko bhej do.",
                  nextStepEn: "Escalate to family.",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const result = await analyseWithGuard(
      {
        senderHeader: "VD-DLHVRY",
        body: SEED_MESSAGES[5].body,
      },
      {
        env: { OPENAI_API_KEY: "test-openai-key" },
        fetchImpl: mockFetch,
      }
    );

    expect(result.engineUsed).toBe("live-llm");
    expect(result.verdict).toBe("DHOKHA");
    expect(result.safetyLockApplied).toBe(false);
    expect(result.spokenHindi).toContain("आप");
  });

  it("falls back cleanly to Layer 1 when the LLM request times out or fails", async () => {
    const failingFetch: typeof fetch = async () => {
      throw new Error("Simulated network outage");
    };

    const result = await analyseWithGuard(
      {
        senderHeader: "+91 82400 11928",
        body: SEED_MESSAGES[1].body,
      },
      {
        env: { GEMINI_API_KEY: "test-gemini-key" },
        fetchImpl: failingFetch,
      }
    );

    expect(result.engineUsed).toBe("offline-guard");
    expect(result.verdict).toBe("DHOKHA");
  });
});

describe("POST /api/analyse route", () => {
  it("analyses a Hindi voice inbox question and returns a DHOKHA verdict with zero keys", async () => {
    const req = new Request("http://localhost:3000/api/analyse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        utterance: "Yeh bijli wala message asli hai kya?",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.resolution.matchedMessageId).toBe("msg-bijli-scam");
    expect(data.analysis.verdict).toBe("DHOKHA");
    expect(data.ambiguousElectricityNote).toContain("1,420");
  });

  it("verifies genuine MSEDCL bill as SURAKSHIT and payable on PAY_BILL intent", async () => {
    const req = new Request("http://localhost:3000/api/analyse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        utterance: "Bijli ka bill bhar do",
      }),
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.resolution.intent).toBe("PAY_BILL");
    expect(data.analysis.verdict).toBe("SURAKSHIT");
    expect(data.analysis.canPayBill).toBe(true);
    expect(data.analysis.billDetails.amountInr).toBe(1420);
  });

  it("returns controlAction for family escalation without unnecessary re-scoring", async () => {
    const req = new Request("http://localhost:3000/api/analyse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        utterance: "Bete ko bhej do",
        selectedMessageId: "msg-sbi-kyc",
      }),
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.controlAction).toBe("ESCALATE_FAMILY");
    expect(data.analysis).toBeNull();
  });

  it("rejects empty request payloads cleanly with HTTP 400", async () => {
    const req = new Request("http://localhost:3000/api/analyse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
