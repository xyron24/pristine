"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RuntimeCapabilities } from "@/lib/env";
import { playListenStopCue, playVerdictSound } from "@/lib/soundEffects";
import type { VerdictLevel } from "@/types/suraksha";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function pickBestHindiVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    return null;
  }

  return (
    voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith("hi") &&
        /google|lekha|neel|swara|madhur/i.test(v.name)
    ) ??
    voices.find((v) => v.lang.toLowerCase() === "hi-in") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ??
    voices.find((v) => v.lang.toLowerCase() === "en-in") ??
    null
  );
}

export interface UseVoiceIOOptions {
  capabilities: RuntimeCapabilities;
  onFinalTranscript: (transcript: string) => void;
}

export interface UseVoiceIOReturn {
  isListening: boolean;
  isSpeaking: boolean;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  speechSupported: boolean;
  interimTranscript: string;
  voiceNotice: string | null;
  toggleListening: () => void;
  stopListening: () => void;
  speak: (text: string, options?: { urgent?: boolean }) => Promise<void>;
  stopSpeaking: () => void;
  playVerdictCue: (verdict: VerdictLevel) => void;
}

export function useVoiceIO({
  capabilities,
  onFinalTranscript,
}: UseVoiceIOOptions): UseVoiceIOReturn {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const finalSubmittedRef = useRef(false);
  const capturedTranscriptRef = useRef("");
  const langFallbackTriedRef = useRef(false);
  const finalCallbackRef = useRef(onFinalTranscript);

  useEffect(() => {
    finalCallbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const supported = Boolean(getSpeechRecognitionCtor());
    setSpeechSupported(supported);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      clearSilenceTimer();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup error
      }
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearSilenceTimer]);

  const stopSpeaking = useCallback(() => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Non-fatal in restricted environments
      }
    }
    setIsSpeaking(false);
  }, []);

  const speakWithBrowser = useCallback((text: string, urgent: boolean) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "hi-IN";
      utterance.rate = urgent ? 0.95 : 0.88;
      utterance.pitch = 1.0;

      const hindiVoice = pickBestHindiVoice();
      if (hindiVoice) {
        utterance.voice = hindiVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  }, []);

  const speak = useCallback(
    async (text: string, options?: { urgent?: boolean }) => {
      const clean = text.trim();
      if (!clean || muted) {
        return;
      }

      stopSpeaking();
      const urgent = Boolean(options?.urgent);

      if (capabilities.ttsProvider !== "browser-speech-synthesis") {
        try {
          const res = await fetch("/api/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: clean, urgent }),
          });
          const data = (await res.json()) as {
            ok?: boolean;
            audioBase64?: string;
            mimeType?: string;
          };

          if (res.ok && data.ok && data.audioBase64 && data.mimeType) {
            const audio = new Audio(
              `data:${data.mimeType};base64,${data.audioBase64}`
            );
            activeAudioRef.current = audio;
            audio.onplay = () => setIsSpeaking(true);
            audio.onended = () => {
              setIsSpeaking(false);
              activeAudioRef.current = null;
            };
            audio.onerror = () => {
              setIsSpeaking(false);
              activeAudioRef.current = null;
              speakWithBrowser(clean, urgent);
            };
            await audio.play();
            return;
          }
        } catch {
          // Seamless fallback to zero-key browser speechSynthesis below
        }
      }

      speakWithBrowser(clean, urgent);
    },
    [capabilities.ttsProvider, muted, speakWithBrowser, stopSpeaking]
  );

  const flushCapturedTranscript = useCallback(() => {
    const clean = capturedTranscriptRef.current.trim();
    if (!finalSubmittedRef.current && clean) {
      finalSubmittedRef.current = true;
      finalCallbackRef.current(clean);
    }
  }, []);

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
    setIsListening(false);
    if (!muted) {
      playListenStopCue();
    }
    flushCapturedTranscript();
  }, [clearSilenceTimer, flushCapturedTranscript, muted]);

  const launchRecognition = useCallback(
    (langCode: string) => {
      const RecognitionCtor = getSpeechRecognitionCtor();
      if (!RecognitionCtor) {
        setSpeechSupported(false);
        setIsListening(false);
        setVoiceNotice(
          "This browser does not support Web Speech recognition. Open http://localhost:3000 in Google Chrome or tap any 1-tap spoken prompt below."
        );
        return;
      }

      if (typeof window !== "undefined" && !window.isSecureContext) {
        setIsListening(false);
        setVoiceNotice(
          "Microphone requires a secure context. Please open http://localhost:3000 (not 0.0.0.0 or a LAN IP)."
        );
        return;
      }

      const recognition = new RecognitionCtor();
      recognition.lang = langCode;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let combined = "";
        let hasFinalSegment = false;

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? "";
          combined += `${text} `;
          if (result.isFinal) {
            hasFinalSegment = true;
          }
        }

        const clean = combined.trim();
        if (clean) {
          capturedTranscriptRef.current = clean;
          setInterimTranscript(clean);

          // Auto-stop smoothly after 2.2s of silence once speech is captured
          clearSilenceTimer();
          silenceTimerRef.current = window.setTimeout(
            () => {
              try {
                recognition.stop();
              } catch {
                // Ignore
              }
            },
            hasFinalSegment ? 1600 : 2800
          );
        }
      };

      recognition.onerror = (event) => {
        clearSilenceTimer();

        // Automatically retry with en-IN if hi-IN is not supported in this browser
        if (
          event.error === "language-not-supported" &&
          langCode === "hi-IN" &&
          !langFallbackTriedRef.current
        ) {
          langFallbackTriedRef.current = true;
          launchRecognition("en-IN");
          return;
        }

        setIsListening(false);

        if (event.error === "no-speech") {
          setVoiceNotice(
            "साफ़ सुनाई नहीं दिया, कृपया माइक के पास आकर दोबारा बोलिए। (No speech heard, please try again.)"
          );
        } else if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          setVoiceNotice(
            "Microphone permission blocked. Click the lock/mic icon in your browser address bar -> Allow Microphone, then tap Speak again."
          );
        } else if (event.error === "audio-capture") {
          setVoiceNotice(
            "No active microphone detected. Check macOS System Settings -> Privacy & Security -> Microphone for your browser."
          );
        } else if (event.error === "network") {
          setVoiceNotice(
            "Browser speech service could not connect (common in Brave/Arc or offline mode). Use Google Chrome on http://localhost:3000 for live mic, or use the 1-tap spoken prompts / text box below."
          );
        } else if (event.error !== "aborted") {
          setVoiceNotice(
            `Microphone stopped (${event.error}). Tap Speak again or use a 1-tap spoken prompt below.`
          );
        }
      };

      recognition.onend = () => {
        clearSilenceTimer();
        setIsListening(false);
        flushCapturedTranscript();
      };

      recognitionRef.current = recognition;
      try {
        setIsListening(true);
        recognition.start();
      } catch {
        setIsListening(false);
        setVoiceNotice("Could not start microphone. Please tap Speak once more.");
      }
    },
    [clearSilenceTimer, flushCapturedTranscript]
  );

  const startListening = useCallback(() => {
    stopSpeaking();
    clearSilenceTimer();
    setVoiceNotice(null);
    setInterimTranscript("");
    capturedTranscriptRef.current = "";
    finalSubmittedRef.current = false;
    langFallbackTriedRef.current = false;

    launchRecognition("hi-IN");
  }, [clearSilenceTimer, launchRecognition, stopSpeaking]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const playVerdictCue = useCallback(
    (verdict: VerdictLevel) => {
      if (!muted) {
        playVerdictSound(verdict);
      }
    },
    [muted]
  );

  return {
    isListening,
    isSpeaking,
    muted,
    setMuted,
    speechSupported,
    interimTranscript,
    voiceNotice,
    toggleListening,
    stopListening,
    speak,
    stopSpeaking,
    playVerdictCue,
  };
}
