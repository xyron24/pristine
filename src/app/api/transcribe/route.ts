import { NextResponse } from "next/server";
import { getRuntimeCapabilities } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const capabilities = getRuntimeCapabilities();

  if (capabilities.sttProvider === "browser-web-speech") {
    return NextResponse.json(
      {
        ok: false,
        fallbackToBrowser: true,
        provider: "browser-web-speech",
        reason:
          "No cloud STT key (DEEPGRAM_API_KEY or OPENAI_API_KEY) configured. Using zero-key browser Web Speech API (hi-IN).",
      },
      { status: 200 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Expected multipart/form-data with an 'audio' file." },
      { status: 400 }
    );
  }

  const audio = formData.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Missing or empty audio blob." },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    if (capabilities.sttProvider === "deepgram" && process.env.DEEPGRAM_API_KEY) {
      const audioBuffer = await audio.arrayBuffer();
      const dgRes = await fetch(
        "https://api.deepgram.com/v1/listen?model=nova-2&language=hi&smart_format=true",
        {
          method: "POST",
          headers: {
            Authorization: `Token ${process.env.DEEPGRAM_API_KEY.trim()}`,
            "Content-Type": audio.type || "audio/webm",
          },
          body: audioBuffer,
          signal: controller.signal,
        }
      );

      if (!dgRes.ok) {
        return NextResponse.json({
          ok: false,
          fallbackToBrowser: true,
          provider: "deepgram",
          reason: `Deepgram request returned HTTP ${dgRes.status}.`,
        });
      }

      const data = (await dgRes.json()) as {
        results?: {
          channels?: Array<{ alternatives?: Array<{ transcript?: string }> }>;
        };
      };
      const transcript =
        data.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() ?? "";

      return NextResponse.json({
        ok: true,
        provider: "deepgram",
        transcript,
      });
    }

    if (capabilities.sttProvider === "openai-whisper" && process.env.OPENAI_API_KEY) {
      const whisperForm = new FormData();
      whisperForm.append("file", audio, "speech.webm");
      whisperForm.append("model", "whisper-1");
      whisperForm.append("language", "hi");

      const oaiRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
        },
        body: whisperForm,
        signal: controller.signal,
      });

      if (!oaiRes.ok) {
        return NextResponse.json({
          ok: false,
          fallbackToBrowser: true,
          provider: "openai-whisper",
          reason: `OpenAI Whisper returned HTTP ${oaiRes.status}.`,
        });
      }

      const data = (await oaiRes.json()) as { text?: string };
      return NextResponse.json({
        ok: true,
        provider: "openai-whisper",
        transcript: data.text?.trim() ?? "",
      });
    }

    return NextResponse.json({
      ok: false,
      fallbackToBrowser: true,
      provider: "browser-web-speech",
      reason: "Cloud STT provider unavailable.",
    });
  } catch {
    return NextResponse.json({
      ok: false,
      fallbackToBrowser: true,
      provider: capabilities.sttProvider,
      reason: "Cloud STT timed out or failed. Falling back to browser speech recognition.",
    });
  } finally {
    clearTimeout(timer);
  }
}
