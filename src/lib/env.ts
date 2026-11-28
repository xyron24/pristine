export type AnalysisMode = "offline-guard" | "live-llm";
export type LlmProvider = "gemini" | "openai" | "none";
export type SttProvider = "deepgram" | "openai-whisper" | "browser-web-speech";
export type TtsProvider = "sarvam" | "elevenlabs" | "browser-speech-synthesis";

export interface RuntimeCapabilities {
  analysisMode: AnalysisMode;
  llmProvider: LlmProvider;
  sttProvider: SttProvider;
  ttsProvider: TtsProvider;
  familyWebhookConfigured: boolean;
  zeroKeyReady: true;
  modeLabel: string;
  modeHint: string;
}

function hasValue(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Inspects process environment variables without ever returning secret values.
 * Always succeeds with zero keys configured, defaulting to Offline Guard Mode.
 */
export function getRuntimeCapabilities(
  env: Record<string, string | undefined> = process.env
): RuntimeCapabilities {
  const hasGemini = hasValue(env.GEMINI_API_KEY);
  const hasOpenAi = hasValue(env.OPENAI_API_KEY);
  const hasDeepgram = hasValue(env.DEEPGRAM_API_KEY);
  const hasSarvam = hasValue(env.SARVAM_API_KEY);
  const hasElevenLabs = hasValue(env.ELEVENLABS_API_KEY);
  const hasWebhook = hasValue(env.FAMILY_WEBHOOK_URL);

  const llmProvider: LlmProvider = hasGemini
    ? "gemini"
    : hasOpenAi
      ? "openai"
      : "none";

  const analysisMode: AnalysisMode =
    llmProvider === "none" ? "offline-guard" : "live-llm";

  const sttProvider: SttProvider = hasDeepgram
    ? "deepgram"
    : hasOpenAi
      ? "openai-whisper"
      : "browser-web-speech";

  const ttsProvider: TtsProvider = hasSarvam
    ? "sarvam"
    : hasElevenLabs
      ? "elevenlabs"
      : "browser-speech-synthesis";

  const modeLabel =
    analysisMode === "live-llm"
      ? `Live LLM Mode (${llmProvider === "gemini" ? "Gemini" : "OpenAI"} + Deterministic Guard)`
      : "Offline Guard Mode (Zero-Key Deterministic Engine)";

  const modeHint =
    analysisMode === "live-llm"
      ? "Layer 1 rule guard and Layer 2 LLM analysis are both active."
      : "Running fully offline with zero API keys. Add GEMINI_API_KEY or OPENAI_API_KEY in .env for Live LLM Mode.";

  return {
    analysisMode,
    llmProvider,
    sttProvider,
    ttsProvider,
    familyWebhookConfigured: hasWebhook,
    zeroKeyReady: true,
    modeLabel,
    modeHint,
  };
}
