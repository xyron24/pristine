"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RuntimeCapabilities } from "@/lib/env";
import {
  playListenStartCue,
  playListenStopCue,
  playVerdictSound,
} from "@/lib/soundEffects";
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
  const finalCapturedRef = useRef(false);
  const latestInterimRef = useRef("");
  const finalCallbackRef = useRef(onFinalTranscript);

  useEffect(() => {
    finalCallbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    const supported = Boolean(getSpeechRecognitionCtor());
    setSpeechSupported(supported);

    // Pre-warm voice list in Chrome/Safari
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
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
  }, []);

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

  const speakWithBrowser = useCallback(
    (text: string, urgent: boolean) => {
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
    },
    []
  );

  const speak = useCallback(
    async (text: string, options?: { urgent?: boolean }) => {
      const clean = text.trim();
      if (!clean || muted) {
        return;
      }

      stopSpeaking();
      const urgent = Boolean(options?.urgent);

      // Try optional cloud TTS upgrade only when a cloud key is configured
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

  const stopListening = useCallback(() => {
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
  }, [muted]);

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) {
      setSpeechSupported(false);
      setVoiceNotice(
        "Voice mic is not supported in this browser. Tap any Quick Spoken Prompt chip below or type your question."
      );
      return;
    }

    stopSpeaking();
    setVoiceNotice(null);
    setInterimTranscript("");
    latestInterimRef.current = "";
    finalCapturedRef.current = false;

    const recognition = new RecognitionCtor();
    recognition.lang = "hi-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      if (!muted) {
        playListenStartCue();
      }
    };

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalText += `${transcript} `;
        } else {
          interim += transcript;
        }
      }

      if (interim.trim()) {
        latestInterimRef.current = interim.trim();
        setInterimTranscript(interim.trim());
      }

      if (finalText.trim()) {
        finalCapturedRef.current = true;
        const cleanFinal = finalText.trim();
        latestInterimRef.current = cleanFinal;
        setInterimTranscript(cleanFinal);
        finalCallbackRef.current(cleanFinal);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === "no-speech") {
        setVoiceNotice(
          "साफ़ सुनाई नहीं दिया, कृपया पास से दोबारा बोलिए। (No speech heard, please try again.)"
        );
      } else if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setVoiceNotice(
          "Microphone permission blocked. Allow mic access in browser settings or use the 1-tap spoken prompts below."
        );
      } else if (event.error !== "aborted") {
        setVoiceNotice(
          "Mic capture paused. Tap Speak again or use a Quick Spoken Prompt below."
        );
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      if (!finalCapturedRef.current && latestInterimRef.current.trim()) {
        finalCapturedRef.current = true;
        finalCallbackRef.current(latestInterimRef.current.trim());
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNotice("Could not start microphone. Please tap Speak once more.");
    }
  }, [muted, stopSpeaking]);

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
