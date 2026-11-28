import { describe, expect, it } from "vitest";
import { getRuntimeCapabilities } from "@/lib/env";
import { GET } from "@/app/api/health/route";

describe("getRuntimeCapabilities", () => {
  it("defaults cleanly to offline-guard mode when no keys are configured", () => {
    const caps = getRuntimeCapabilities({});

    expect(caps.analysisMode).toBe("offline-guard");
    expect(caps.llmProvider).toBe("none");
    expect(caps.sttProvider).toBe("browser-web-speech");
    expect(caps.ttsProvider).toBe("browser-speech-synthesis");
    expect(caps.familyWebhookConfigured).toBe(false);
    expect(caps.zeroKeyReady).toBe(true);
  });

  it("treats blank or whitespace-only keys as unconfigured", () => {
    const caps = getRuntimeCapabilities({
      GEMINI_API_KEY: "   ",
      OPENAI_API_KEY: "",
      SARVAM_API_KEY: "\t\n",
      FAMILY_WEBHOOK_URL: "  ",
    });

    expect(caps.analysisMode).toBe("offline-guard");
    expect(caps.llmProvider).toBe("none");
    expect(caps.ttsProvider).toBe("browser-speech-synthesis");
    expect(caps.familyWebhookConfigured).toBe(false);
  });

  it("enables live-llm mode with Gemini priority when GEMINI_API_KEY is present", () => {
    const caps = getRuntimeCapabilities({
      GEMINI_API_KEY: "test-gemini-key",
      OPENAI_API_KEY: "test-openai-key",
      DEEPGRAM_API_KEY: "test-deepgram-key",
      SARVAM_API_KEY: "test-sarvam-key",
      FAMILY_WEBHOOK_URL: "https://example.com/webhook",
    });

    expect(caps.analysisMode).toBe("live-llm");
    expect(caps.llmProvider).toBe("gemini");
    expect(caps.sttProvider).toBe("deepgram");
    expect(caps.ttsProvider).toBe("sarvam");
    expect(caps.familyWebhookConfigured).toBe(true);
  });

  it("falls back to OpenAI for LLM and Whisper STT when only OPENAI_API_KEY is set", () => {
    const caps = getRuntimeCapabilities({
      OPENAI_API_KEY: "test-openai-key",
      ELEVENLABS_API_KEY: "test-eleven-key",
    });

    expect(caps.analysisMode).toBe("live-llm");
    expect(caps.llmProvider).toBe("openai");
    expect(caps.sttProvider).toBe("openai-whisper");
    expect(caps.ttsProvider).toBe("elevenlabs");
  });
});

describe("GET /api/health", () => {
  it("returns 200 OK with mode metadata and never leaks environment secrets", async () => {
    const originalGemini = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "super-secret-do-not-expose";

    try {
      const response = await GET();
      expect(response.status).toBe(200);

      const rawBody = await response.text();
      expect(rawBody).not.toContain("super-secret-do-not-expose");

      const body = JSON.parse(rawBody);
      expect(body.status).toBe("ok");
      expect(body.app).toBe("buzurg-suraksha");
      expect(body.analysisMode).toBe("live-llm");
      expect(body.capabilities.zeroKeyReady).toBe(true);
    } finally {
      if (originalGemini === undefined) {
        delete process.env.GEMINI_API_KEY;
      } else {
        process.env.GEMINI_API_KEY = originalGemini;
      }
    }
  });
});
