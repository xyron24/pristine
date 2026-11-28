import { describe, expect, it } from "vitest";
import { POST as speakPost } from "@/app/api/speak/route";
import { POST as transcribePost } from "@/app/api/transcribe/route";

describe("Optional cloud voice routes in zero-key mode", () => {
  it("POST /api/transcribe falls back cleanly to browser speech recognition when keys are absent", async () => {
    const origDeepgram = process.env.DEEPGRAM_API_KEY;
    const origOpenAi = process.env.OPENAI_API_KEY;
    delete process.env.DEEPGRAM_API_KEY;
    delete process.env.OPENAI_API_KEY;

    try {
      const req = new Request("http://localhost:3000/api/transcribe", {
        method: "POST",
      });
      const res = await transcribePost(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.ok).toBe(false);
      expect(data.fallbackToBrowser).toBe(true);
      expect(data.provider).toBe("browser-web-speech");
    } finally {
      if (origDeepgram !== undefined) process.env.DEEPGRAM_API_KEY = origDeepgram;
      if (origOpenAi !== undefined) process.env.OPENAI_API_KEY = origOpenAi;
    }
  });

  it("POST /api/speak rejects empty text with HTTP 400", async () => {
    const req = new Request("http://localhost:3000/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "   " }),
    });

    const res = await speakPost(req);
    expect(res.status).toBe(400);
  });

  it("POST /api/speak falls back cleanly to browser speechSynthesis when no TTS keys are set", async () => {
    const origSarvam = process.env.SARVAM_API_KEY;
    const origEleven = process.env.ELEVENLABS_API_KEY;
    delete process.env.SARVAM_API_KEY;
    delete process.env.ELEVENLABS_API_KEY;

    try {
      const req = new Request("http://localhost:3000/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "यह संदेश सुरक्षित है।" }),
      });

      const res = await speakPost(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.ok).toBe(false);
      expect(data.fallbackToBrowser).toBe(true);
      expect(data.provider).toBe("browser-speech-synthesis");
    } finally {
      if (origSarvam !== undefined) process.env.SARVAM_API_KEY = origSarvam;
      if (origEleven !== undefined) process.env.ELEVENLABS_API_KEY = origEleven;
    }
  });
});
