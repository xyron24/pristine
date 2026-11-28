import { NextResponse } from "next/server";
import { SEED_MESSAGES } from "@/data/seedMessages";
import { getRuntimeCapabilities } from "@/lib/env";
import { analyseWithGuard } from "@/lib/llmAnalyser";
import { resolveUtterance } from "@/lib/resolver";
import type { InboxMessage, ResolverContext } from "@/types/suraksha";

export const dynamic = "force-dynamic";

interface AnalyseRequestBody {
  utterance?: string;
  selectedMessageId?: string | null;
  customMessages?: InboxMessage[];
  context?: ResolverContext;
}

function sanitizeCustomMessages(raw: unknown): InboxMessage[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter(
      (item): item is InboxMessage =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as InboxMessage).id === "string" &&
        typeof (item as InboxMessage).body === "string" &&
        (item as InboxMessage).body.trim().length > 0
    )
    .slice(0, 20);
}

export async function POST(request: Request) {
  let payload: AnalyseRequestBody;

  try {
    payload = (await request.json()) as AnalyseRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const utterance = typeof payload.utterance === "string" ? payload.utterance.trim() : "";
  const selectedMessageId =
    typeof payload.selectedMessageId === "string"
      ? payload.selectedMessageId
      : payload.context?.selectedMessageId ?? null;

  if (!utterance && !selectedMessageId) {
    return NextResponse.json(
      { ok: false, error: "Provide either an utterance or a selectedMessageId." },
      { status: 400 }
    );
  }

  const customMessages = sanitizeCustomMessages(payload.customMessages);
  const allMessages = [...SEED_MESSAGES, ...customMessages];
  const capabilities = getRuntimeCapabilities();

  const effectiveUtterance = utterance || "Yeh wala message check karo";
  const resolution = resolveUtterance(effectiveUtterance, allMessages, {
    ...payload.context,
    selectedMessageId,
  });

  // Control intents are returned cleanly without re-scoring unrelated text
  if (
    resolution.intent === "REPEAT_SPEECH" ||
    resolution.intent === "ESCALATE_FAMILY" ||
    resolution.intent === "CONFIRM_YES" ||
    resolution.intent === "CONFIRM_NO"
  ) {
    return NextResponse.json({
      ok: true,
      engineMode: capabilities.analysisMode,
      controlAction: resolution.intent,
      resolution,
      analysis: null,
    });
  }

  const analysisInput = resolution.matchedMessage
    ? {
        id: resolution.matchedMessage.id,
        channel: resolution.matchedMessage.channel,
        senderName: resolution.matchedMessage.senderName,
        senderHeader: resolution.matchedMessage.senderHeader,
        body: resolution.matchedMessage.body,
        isForwardedManyTimes: resolution.matchedMessage.isForwardedManyTimes,
        billDetails: resolution.matchedMessage.billDetails,
      }
    : {
        body: effectiveUtterance,
        senderHeader: "Spoken Query",
      };

  const analysis = await analyseWithGuard(analysisInput);

  const ambiguousElectricityNote = resolution.isAmbiguousElectricityRef
    ? "Note: Your inbox also contains a genuine Rs. 1,420 MSEDCL bill from JX-MSEDCL-S. Say 'Bijli ka bill bhar do' to review that genuine bill."
    : undefined;

  return NextResponse.json({
    ok: true,
    engineMode: analysis.engineUsed,
    controlAction: null,
    resolution,
    analysis,
    ambiguousElectricityNote,
  });
}
