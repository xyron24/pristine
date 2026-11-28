import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/escalate/route";

describe("POST /api/escalate - family escalation route", () => {
  it("creates a bilingual FamilyAlert card and WhatsApp share link with zero keys", async () => {
    const origWebhook = process.env.FAMILY_WEBHOOK_URL;
    delete process.env.FAMILY_WEBHOOK_URL;

    try {
      const req = new Request("http://localhost:3000/api/escalate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName: "Rohan (Beta)",
          sourceType: "MESSAGE",
          verdict: "DHOKHA",
          senderLabel: "+91 98312 44019",
          originalSnippet:
            "Your SBI YONO account will be BLOCKED today at 8 PM. Click http://bit.ly/sbi-pan-kyc26",
          matchedReasons: [
            "Sent from a personal 10-digit mobile number impersonating SBI.",
            "Uses shortened bit.ly link and demands OTP.",
          ],
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.alert.recipientName).toBe("Rohan (Beta)");
      expect(data.alert.verdict).toBe("DHOKHA");
      expect(data.alert.webhookDelivered).toBe(false);
      expect(data.alert.whatsappShareUrl).toContain("https://wa.me/?text=");
      expect(data.alert.whatsappShareUrl).toContain("SBI");
      expect(data.spokenHindi).toContain("चिंता मत कीजिए");
    } finally {
      if (origWebhook !== undefined) {
        process.env.FAMILY_WEBHOOK_URL = origWebhook;
      }
    }
  });

  it("formats blocked scam-call escalations accurately", async () => {
    const req = new Request("http://localhost:3000/api/escalate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceType: "SCAM_CALL",
        verdict: "DHOKHA",
        senderLabel: "+91 92114 00420 (Mumbai Cyber Crime / TRAI)",
        originalSnippet:
          "Aapke Aadhaar card se illegal parcel pakda gaya hai aur Digital Arrest warrant nikla hai.",
        matchedReasons: ["Fake Digital Arrest extortion call."],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.alert.sourceType).toBe("SCAM_CALL");
    expect(data.alert.summaryEn).toContain("Blocked Scam Call");
  });

  it("rejects requests missing originalSnippet with HTTP 400", async () => {
    const req = new Request("http://localhost:3000/api/escalate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verdict: "DHOKHA" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
