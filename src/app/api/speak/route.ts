import { NextResponse } from "next/server";
import { getRuntimeCapabilities } from "@/lib/env";

export const dynamic = "force-dynamic";

interface SpeakRequestBody {
  text?: string;
  urgent?: boolean;
}

export async function POST(request: Request) {
  let payload: SpeakRequestBody;
  try {
    payload = (await request.json()) as SpeakRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const text = typeof payload.text === "string" ? payload.text.trim() : "";
  if (!text) {
    return NextResponse.json(
      { ok: false, error: "Provide non-empty 'text' to synthesize." },
      { status: 400 }
    );
  }

  const capabilities = getRuntimeCapabilities();
  if (capabilities.ttsProvider === "browser-speech-synthesis") {
    return NextResponse.json(
      {
        ok: false,
        fallbackToBrowser: true,
        provider: "browser-speech-synthesis",
        reason:
          "No cloud TTS key (SARVAM_API_KEY or ELEVENLABS_API_KEY) configured. Using zero-key browser Hindi speechSynthesis.",
      },
      { status: 200 }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    if (capabilities.ttsProvider === "sarvam" && process.env.SARVAM_API_KEY) {
      const sarvamRes = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": process.env.SARVAM_API_KEY.trim(),
        },
        body: JSON.stringify({
          inputs: [text.slice(0, 500)],
          target_language_code: "hi-IN",
          speaker: "meera",
          pace: payload.urgent ? 0.98 : 0.88,
          model: "bulbul:v1",
        }),
        signal: controller.signal,
      });

      if (!sarvamRes.ok) {
        return NextResponse.json({
          ok: false,
          fallbackToBrowser: true,
          provider: "sarvam",
          reason: `Sarvam TTS returned HTTP ${sarvamRes.status}.`,
        });
      }

      const data = (await sarvamRes.json()) as { audios?: string[] };
      const base64Audio = data.audios?.[0];
      if (!base64Audio) {
        return NextResponse.json({
          ok: false,
          fallbackToBrowser: true,
          provider: "sarvam",
          reason: "Sarvam TTS response contained no audio.",
        });
      }

      return NextResponse.json({
        ok: true,
        provider: "sarvam",
        mimeType: "audio/wav",
        audioBase64: base64Audio,
      });
    }

    if (
      capabilities.ttsProvider === "elevenlabs" &&
      process.env.ELEVENLABS_API_KEY
    ) {
      const voiceId = "EXAVITQu4vr4xnSDxMaL";
      const elRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "xi-api-key": process.env.ELEVENLABS_API_KEY.trim(),
          },
          body: JSON.stringify({
            text: text.slice(0, 500),
            model_id: "eleven_multilingual_v2",
          }),
          signal: controller.signal,
        }
      );

      if (!elRes.ok) {
        return NextResponse.json({
          ok: false,
          fallbackToBrowser: true,
          provider: "elevenlabs",
          reason: `ElevenLabs TTS returned HTTP ${elRes.status}.`,
        });
      }

      const buffer = Buffer.from(await elRes.arrayBuffer());
      return NextResponse.json({
        ok: true,
        provider: "elevenlabs",
        mimeType: "audio/mpeg",
        audioBase64: buffer.toString("base64"),
      });
    }

    return NextResponse.json({
      ok: false,
      fallbackToBrowser: true,
      provider: "browser-speech-synthesis",
      reason: "Cloud TTS provider unavailable.",
    });
  } catch {
    return NextResponse.json({
      ok: false,
      fallbackToBrowser: true,
      provider: capabilities.ttsProvider,
      reason: "Cloud TTS timed out or failed. Falling back to browser speechSynthesis.",
    });
  } finally {
    clearTimeout(timer);
  }
}
