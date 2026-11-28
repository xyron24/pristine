import { describe, expect, it } from "vitest";
import { SEED_MESSAGES } from "@/data/seedMessages";
import {
  createBillReadbackSession,
  createInitialConsentState,
  evaluateSpokenConsent,
  transitionConsentState,
} from "@/lib/consentMachine";
import { analyseInboxMessage } from "@/lib/scamEngine";
import { POST } from "@/app/api/pay-bill/route";

describe("evaluateSpokenConsent - strict two-step safety gate", () => {
  it("approves only clear, unambiguous affirmative payment phrases", () => {
    const valid = [
      "Haan, pay kar do",
      "हाँ, पे कर दो",
      "हाँ, भर दो",
      "Yes, pay",
      "Ji haan kar dijiye",
      "Haan ji bhar do",
    ];

    for (const phrase of valid) {
      const res = evaluateSpokenConsent(phrase, 0.92);
      expect(res.approved).toBe(true);
      expect(res.decision).toBe("APPROVE");
    }
  });

  it("cancels safely on deferral, negation, hesitation, ambiguity, silence, or low ASR confidence", () => {
    const unsafe = [
      "",
      "   ",
      "Baad mein",
      "बाद में करेंगे",
      "Nahi, ruko",
      "Haan... nahi ruko baad mein",
      "Shayad kal kar denge",
      "Pata nahi",
      "Hello kaun bol raha hai",
      "Maybe later",
      "Cancel",
    ];

    for (const phrase of unsafe) {
      const res = evaluateSpokenConsent(phrase, 0.95);
      expect(res.approved).toBe(false);
      expect(res.decision).toBe("CANCEL");
    }

    // Even a valid phrase must cancel if ASR confidence is too low
    const lowConf = evaluateSpokenConsent("Haan, pay kar do", 0.42);
    expect(lowConf.approved).toBe(false);
    expect(lowConf.decision).toBe("CANCEL");
  });
});

describe("createBillReadbackSession & state transitions", () => {
  it("blocks scam and uncertain messages from ever entering bill read-back", () => {
    const byId = Object.fromEntries(SEED_MESSAGES.map((m) => [m.id, m]));

    for (const badId of [
      "msg-sbi-kyc",
      "msg-bijli-scam",
      "msg-sugar-cure",
      "msg-courier-ambig",
      "msg-epfo-pension",
    ]) {
      const msg = byId[badId];
      const analysis = analyseInboxMessage(msg);
      expect(createBillReadbackSession(msg, analysis)).toBeNull();
    }
  });

  it("creates a read-back session strictly for the verified Rs 1,420 MSEDCL bill", () => {
    const mseb = SEED_MESSAGES.find((m) => m.id === "msg-mseb-bill")!;
    const analysis = analyseInboxMessage(mseb);
    const session = createBillReadbackSession(mseb, analysis);

    expect(session).not.toBeNull();
    expect(session?.readbackNonce.startsWith("rb-")).toBe(true);
    expect(session?.readbackSpokenHi).toContain("1,420");

    const awaiting = transitionConsentState(createInitialConsentState(), {
      type: "START_READBACK",
      session: session!,
    });
    expect(awaiting.phase).toBe("AWAITING_SPOKEN_CONSENT");

    const cancelled = transitionConsentState(awaiting, {
      type: "CANCEL",
      reason: "User said baad mein",
      utterance: "Baad mein",
    });
    expect(cancelled.phase).toBe("CANCELLED");
    expect(cancelled.receipt).toBeNull();
  });
});

describe("POST /api/pay-bill route", () => {
  it("rejects scam messages with HTTP 403 even if a nonce and affirmative phrase are sent", async () => {
    const req = new Request("http://localhost:3000/api/pay-bill", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messageId: "msg-bijli-scam",
        readbackNonce: "rb-1234567890",
        consentUtterance: "Haan, pay kar do",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("rejects requests missing a Step 1 read-back nonce with HTTP 400", async () => {
    const req = new Request("http://localhost:3000/api/pay-bill", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messageId: "msg-mseb-bill",
        consentUtterance: "Haan, pay kar do",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns CANCELLED with null receipt when senior says 'Baad mein'", async () => {
    const req = new Request("http://localhost:3000/api/pay-bill", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messageId: "msg-mseb-bill",
        readbackNonce: "rb-987654321",
        consentUtterance: "Baad mein",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe("CANCELLED");
    expect(data.receipt).toBeNull();
  });

  it("returns PAID with a demo BBPS receipt on explicit 'Haan, pay kar do' for verified MSEDCL bill", async () => {
    const req = new Request("http://localhost:3000/api/pay-bill", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messageId: "msg-mseb-bill",
        readbackNonce: "rb-987654321",
        consentUtterance: "Haan, pay kar do",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe("PAID");
    expect(data.receipt.receiptId).toMatch(/^BBPS-DEMO-\d{6}$/);
    expect(data.receipt.amountInr).toBe(1420);
  });
});
