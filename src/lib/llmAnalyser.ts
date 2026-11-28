import { getRuntimeCapabilities } from "@/lib/env";
import {
  analyseWithRuleEngine,
  hasCriticalDeterministicFlags,
  type AnalysisInput,
} from "@/lib/scamEngine";
import type { AnalysisResult, VerdictLevel } from "@/types/suraksha";

const LLM_TIMEOUT_MS = 4000;

interface LlmStructuredPayload {
  verdict: VerdictLevel;
  headlineHi: string;
  headlineHinglish: string;
  headlineEn: string;
  spokenHindi: string;
  explanationHi: string;
  explanationHinglish: string;
  explanationEn: string;
  nextStepHi: string;
  nextStepHinglish: string;
  nextStepEn: string;
}

export interface GuardOptions {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const VERDICT_RANK: Record<VerdictLevel, number> = {
  SURAKSHIT: 0,
  PAKKA_NAHI: 1,
  DHOKHA: 2,
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function parseLlmPayload(rawText: string): LlmStructuredPayload | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    const verdict = parsed.verdict;
    if (
      verdict !== "SURAKSHIT" &&
      verdict !== "PAKKA_NAHI" &&
      verdict !== "DHOKHA"
    ) {
      return null;
    }

    if (
      !isNonEmptyString(parsed.spokenHindi) ||
      !isNonEmptyString(parsed.explanationHi) ||
      !isNonEmptyString(parsed.explanationHinglish) ||
      !isNonEmptyString(parsed.explanationEn)
    ) {
      return null;
    }

    return {
      verdict,
      headlineHi: isNonEmptyString(parsed.headlineHi)
        ? parsed.headlineHi.trim()
        : verdict === "DHOKHA"
          ? "धोखा है · सावधान रहें"
          : verdict === "PAKKA_NAHI"
            ? "पक्का नहीं · जांच जरूरी है"
            : "सुरक्षित संदेश",
      headlineHinglish: isNonEmptyString(parsed.headlineHinglish)
        ? parsed.headlineHinglish.trim()
        : verdict === "DHOKHA"
          ? "DHOKHA HAI - Savdhan Rahein"
          : verdict === "PAKKA_NAHI"
            ? "Pakka Nahi - Savdhani Baratein"
            : "Surakshit Message",
      headlineEn: isNonEmptyString(parsed.headlineEn)
        ? parsed.headlineEn.trim()
        : verdict === "DHOKHA"
          ? "SCAM DETECTED"
          : verdict === "PAKKA_NAHI"
            ? "Uncertain - Caution Advised"
            : "Safe Message",
      spokenHindi: parsed.spokenHindi.trim(),
      explanationHi: parsed.explanationHi.trim(),
      explanationHinglish: parsed.explanationHinglish.trim(),
      explanationEn: parsed.explanationEn.trim(),
      nextStepHi: isNonEmptyString(parsed.nextStepHi)
        ? parsed.nextStepHi.trim()
        : "कृपया सावधान रहें और जरूरत हो तो परिवार से पूछें।",
      nextStepHinglish: isNonEmptyString(parsed.nextStepHinglish)
        ? parsed.nextStepHinglish.trim()
        : "Kripya savdhan rahein aur zaroorat ho to parivar se puchein.",
      nextStepEn: isNonEmptyString(parsed.nextStepEn)
        ? parsed.nextStepEn.trim()
        : "Stay cautious and verify with family if unsure.",
    };
  } catch {
    return null;
  }
}

function buildLlmPrompt(input: AnalysisInput, layer1: AnalysisResult): string {
  const flagSummary =
    layer1.redFlags.length > 0
      ? layer1.redFlags.map((f) => `- [${f.severity}] ${f.labelEn} (${f.evidence})`).join("\n")
      : "- None detected by rule layer";

  return [
    "You are Buzurg Suraksha, a warm, respectful digital safety companion for Indian senior citizens (65+).",
    'Always address the user respectfully in Hindi using "Aap" (never "Tu" or robotic phrasing).',
    "Return ONLY valid JSON matching these exact keys:",
    "{ verdict: 'SURAKSHIT' | 'PAKKA_NAHI' | 'DHOKHA', headlineHi, headlineHinglish, headlineEn, spokenHindi, explanationHi, explanationHinglish, explanationEn, nextStepHi, nextStepHinglish, nextStepEn }",
    "Keep spokenHindi calm, clear, and under 45 words so text-to-speech reads comfortably.",
    `Channel: ${input.channel ?? "Spoken Query"}`,
    `Sender: ${input.senderHeader ?? input.senderName ?? "Unknown"}`,
    `Message Body: ${input.body}`,
    `Layer 1 Deterministic Assessment: ${layer1.verdict}`,
    `Layer 1 Red Flags:\n${flagSummary}`,
  ].join("\n");
}

async function callGemini(
  apiKey: string,
  prompt: string,
  fetchImpl: typeof fetch,
  signal: AbortSignal
): Promise<LlmStructuredPayload | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetchImpl(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
    signal,
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return text ? parseLlmPayload(text) : null;
}

async function callOpenAi(
  apiKey: string,
  prompt: string,
  fetchImpl: typeof fetch,
  signal: AbortSignal
): Promise<LlmStructuredPayload | null> {
  const response = await fetchImpl("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are Buzurg Suraksha, a respectful Indian senior safety assistant. Return strictly valid JSON.",
        },
        { role: "user", content: prompt },
      ],
    }),
    signal,
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  return text ? parseLlmPayload(text) : null;
}

/**
 * Dual-mode analysis entrypoint:
 * - Always runs Layer 1 deterministic Indian scam engine first.
 * - When an optional Gemini or OpenAI key is configured, runs Layer 2 with a 4s timeout.
 * - Enforces a strict non-downgrade safety lock so Layer 2 can never mark a Layer 1 DHOKHA
 *   or unverified-link PAKKA_NAHI as SURAKSHIT.
 */
export async function analyseWithGuard(
  input: AnalysisInput,
  options: GuardOptions = {}
): Promise<AnalysisResult> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? LLM_TIMEOUT_MS;

  const layer1 = analyseWithRuleEngine(input);
  const capabilities = getRuntimeCapabilities(env);

  if (capabilities.analysisMode !== "live-llm") {
    return layer1;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const prompt = buildLlmPrompt(input, layer1);
    const llmResult =
      capabilities.llmProvider === "gemini" && env.GEMINI_API_KEY
        ? await callGemini(env.GEMINI_API_KEY.trim(), prompt, fetchImpl, controller.signal)
        : capabilities.llmProvider === "openai" && env.OPENAI_API_KEY
          ? await callOpenAi(env.OPENAI_API_KEY.trim(), prompt, fetchImpl, controller.signal)
          : null;

    if (!llmResult) {
      return layer1;
    }

    const layer1Rank = VERDICT_RANK[layer1.verdict];
    const llmRank = VERDICT_RANK[llmResult.verdict];

    // Safety lock: LLM may raise risk severity, never downgrade a Layer 1 DHOKHA
    // (or any critical flag / unverified-link caution) to a safer tier.
    const mustLockVerdict =
      (layer1.verdict === "DHOKHA" && llmRank < layer1Rank) ||
      (hasCriticalDeterministicFlags(layer1) && llmResult.verdict !== "DHOKHA") ||
      (layer1.verdict === "PAKKA_NAHI" && llmResult.verdict === "SURAKSHIT");

    if (mustLockVerdict) {
      return {
        ...layer1,
        engineUsed: "live-llm",
        safetyLockApplied: true,
      };
    }

    const finalVerdict = llmRank >= layer1Rank ? llmResult.verdict : layer1.verdict;
    return {
      verdict: finalVerdict,
      confidence: Math.max(layer1.confidence, 0.9),
      engineUsed: "live-llm",
      safetyLockApplied: false,
      headlineHi: llmResult.headlineHi,
      headlineHinglish: llmResult.headlineHinglish,
      headlineEn: llmResult.headlineEn,
      spokenHindi: llmResult.spokenHindi,
      explanationHi: llmResult.explanationHi,
      explanationHinglish: llmResult.explanationHinglish,
      explanationEn: llmResult.explanationEn,
      nextStepHi: llmResult.nextStepHi,
      nextStepHinglish: llmResult.nextStepHinglish,
      nextStepEn: llmResult.nextStepEn,
      redFlags: layer1.redFlags,
      canPayBill: finalVerdict === "SURAKSHIT" && Boolean(input.billDetails),
      canEscalateFamily: finalVerdict !== "SURAKSHIT",
      billDetails: finalVerdict === "SURAKSHIT" ? input.billDetails : undefined,
    };
  } catch {
    // Graceful fallback to Layer 1 on timeout, abort, or network outage
    return layer1;
  } finally {
    clearTimeout(timer);
  }
}
