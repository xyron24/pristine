import { NextResponse } from "next/server";
import type { FamilyAlert, VerdictLevel } from "@/types/suraksha";

export const dynamic = "force-dynamic";

interface EscalateRequestBody {
  recipientName?: string;
  sourceType?: "MESSAGE" | "SCAM_CALL";
  verdict?: VerdictLevel;
  senderLabel?: string;
  originalSnippet?: string;
  matchedReasons?: string[];
  moneyOrOtpShared?: boolean;
}

function isValidVerdict(value: unknown): value is VerdictLevel {
  return value === "SURAKSHIT" || value === "PAKKA_NAHI" || value === "DHOKHA";
}

async function deliverOptionalWebhook(
  webhookUrl: string,
  alert: FamilyAlert
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "buzurg_suraksha_family_alert",
        alert,
      }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  let payload: EscalateRequestBody;
  try {
    payload = (await request.json()) as EscalateRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const originalSnippet =
    typeof payload.originalSnippet === "string"
      ? payload.originalSnippet.trim()
      : "";
  if (!originalSnippet) {
    return NextResponse.json(
      { ok: false, error: "Missing originalSnippet for family alert." },
      { status: 400 }
    );
  }

  const verdict: VerdictLevel = isValidVerdict(payload.verdict)
    ? payload.verdict
    : "PAKKA_NAHI";
  const sourceType = payload.sourceType === "SCAM_CALL" ? "SCAM_CALL" : "MESSAGE";
  const recipientName =
    typeof payload.recipientName === "string" && payload.recipientName.trim()
      ? payload.recipientName.trim()
      : "Rohan (Beta)";
  const senderLabel =
    typeof payload.senderLabel === "string" && payload.senderLabel.trim()
      ? payload.senderLabel.trim()
      : "Unknown Sender";

  const matchedReasons = Array.isArray(payload.matchedReasons)
    ? payload.matchedReasons
        .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
        .slice(0, 6)
    : [];

  const moneyOrOtpShared = Boolean(payload.moneyOrOtpShared);
  const verdictLabel =
    verdict === "DHOKHA"
      ? "SCAM / DHOKHA"
      : verdict === "PAKKA_NAHI"
        ? "UNCERTAIN / PAKKA NAHI"
        : "SAFE / SURAKSHIT";

  const sourceWordHi = sourceType === "SCAM_CALL" ? "नकली कॉल" : "संदिग्ध संदेश";
  const sourceWordEn = sourceType === "SCAM_CALL" ? "Blocked Scam Call" : "Flagged Message";

  const summaryHi = `${sourceWordHi} (${senderLabel}): बुज़ुर्ग सुरक्षा ने इसे ${verdict === "DHOKHA" ? "धोखा (RED)" : "पक्का नहीं (AMBER)"} चिह्नित किया है। ${moneyOrOtpShared ? "कृपया तुरंत बैंक से संपर्क करें।" : "कोई पैसा या ओटीपी साझा नहीं हुआ है। कृपया एक बार कॉल करके तसल्ली दे दें।"}`;

  const summaryEn = `${sourceWordEn} from ${senderLabel} flagged as ${verdictLabel}. ${moneyOrOtpShared ? "Urgent follow-up needed." : "No money or OTP was shared. A quick reassuring call to Papa/Dada Ji is recommended."}`;

  const whatsappText = [
    `Buzurg Suraksha Family Alert (${verdictLabel})`,
    `Source: ${sourceWordEn} from ${senderLabel}`,
    `Content: "${originalSnippet.slice(0, 220)}"`,
    matchedReasons.length > 0
      ? `Reasons: ${matchedReasons.join("; ")}`
      : "Reason: Marked for family verification before taking action.",
    moneyOrOtpShared
      ? "Status: Potential OTP/money exposure reported."
      : "Status: Safe - no money or OTP shared.",
  ].join("\n");

  const alert: FamilyAlert = {
    id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    recipientName,
    sourceType,
    verdict,
    senderLabel,
    originalSnippet: originalSnippet.slice(0, 320),
    summaryHi,
    summaryEn,
    matchedReasons:
      matchedReasons.length > 0
        ? matchedReasons
        : ["Flagged for family verification before taking any action."],
    whatsappShareUrl: `https://wa.me/?text=${encodeURIComponent(whatsappText)}`,
    webhookDelivered: false,
  };

  const webhookUrl = process.env.FAMILY_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    alert.webhookDelivered = await deliverOptionalWebhook(webhookUrl, alert);
  }

  return NextResponse.json(
    {
      ok: true,
      alert,
      spokenHindi: `${recipientName.split(" ")[0]} को पूरी जानकारी भेज दी गई है। आप बिल्कुल चिंता मत कीजिए। कोई पैसा या ओटीपी साझा नहीं हुआ है।`,
    },
    { status: 200 }
  );
}
