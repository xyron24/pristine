import { NextResponse } from "next/server";
import { SEED_MESSAGES } from "@/data/seedMessages";
import { evaluateSpokenConsent } from "@/lib/consentMachine";
import { analyseInboxMessage } from "@/lib/scamEngine";
import type { BillPaymentReceipt } from "@/types/suraksha";

export const dynamic = "force-dynamic";

interface PayBillRequestBody {
  messageId?: string;
  readbackNonce?: string;
  consentUtterance?: string;
  asrConfidence?: number;
}

export async function POST(request: Request) {
  let payload: PayBillRequestBody;

  try {
    payload = (await request.json()) as PayBillRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const messageId =
    typeof payload.messageId === "string" ? payload.messageId.trim() : "";
  const readbackNonce =
    typeof payload.readbackNonce === "string"
      ? payload.readbackNonce.trim()
      : "";
  const consentUtterance =
    typeof payload.consentUtterance === "string"
      ? payload.consentUtterance.trim()
      : "";
  const asrConfidence =
    typeof payload.asrConfidence === "number" ? payload.asrConfidence : 1.0;

  if (!messageId) {
    return NextResponse.json(
      { ok: false, error: "Missing messageId." },
      { status: 400 }
    );
  }

  if (!readbackNonce.startsWith("rb-") || readbackNonce.length < 8) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Step 1 bill read-back nonce is required before payment consent can be processed.",
      },
      { status: 400 }
    );
  }

  const message = SEED_MESSAGES.find((m) => m.id === messageId);
  if (!message) {
    return NextResponse.json(
      { ok: false, error: "Referenced bill message not found." },
      { status: 404 }
    );
  }

  // Server-side Layer 1 safety check: never allow payment on DHOKHA, PAKKA_NAHI, or non-bill messages
  const verification = analyseInboxMessage(message);
  if (verification.verdict !== "SURAKSHIT" || !message.billDetails) {
    return NextResponse.json(
      {
        ok: false,
        status: "BLOCKED",
        error:
          "Payment blocked: this message did not pass verified SURAKSHIT bill checks.",
        verdict: verification.verdict,
      },
      { status: 403 }
    );
  }

  // Strict Step 2 spoken consent validation
  const consent = evaluateSpokenConsent(consentUtterance, asrConfidence);
  if (!consent.approved) {
    return NextResponse.json(
      {
        ok: true,
        status: "CANCELLED",
        receipt: null,
        reason: consent.reason,
        spokenHindi:
          "ठीक है, बिल का भुगतान रोक दिया गया है। कोई पैसा नहीं कटा है। आप जब चाहें दोबारा पूछ सकते हैं।",
      },
      { status: 200 }
    );
  }

  const receiptId = `BBPS-DEMO-${Math.floor(100000 + Math.random() * 900000)}`;
  const receipt: BillPaymentReceipt = {
    receiptId,
    paidAt: new Date().toISOString(),
    billerName: message.billDetails.billerName,
    consumerNumber: message.billDetails.consumerNumber,
    amountInr: message.billDetails.amountInr,
    dueDate: message.billDetails.dueDate,
    consentUtterance,
    mode: "DEMO_BBPS_UPI",
  };

  const formattedAmount = message.billDetails.amountInr.toLocaleString("en-IN");
  return NextResponse.json(
    {
      ok: true,
      status: "PAID",
      receipt,
      spokenHindi: `भुगतान पूरा हुआ। ${message.billDetails.billerName} के ${formattedAmount} रुपये का डेमो बिल भर दिया गया है। आपकी रसीद संख्या ${receiptId} है।`,
    },
    { status: 200 }
  );
}
