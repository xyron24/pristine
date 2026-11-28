import {
  ShieldCheck,
  Mic,
  PhoneOff,
  ReceiptIndianRupee,
  Users,
  Cpu,
  WifiOff,
} from "lucide-react";
import { getRuntimeCapabilities } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const capabilities = getRuntimeCapabilities();
  const isLiveLlm = capabilities.analysisMode === "live-llm";

  return (
    <main className="min-h-dvh bg-paper px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="rounded-2xl border border-paper-border bg-paper-card p-6 shadow-soft sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-safe text-white">
                <ShieldCheck className="h-8 w-8" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  बुज़ुर्ग सुरक्षा · Buzurg Suraksha
                </h1>
                <p className="mt-1 text-lg text-ink-muted">
                  आवाज़ से सुरक्षित SMS, कॉल और बिल जांच
                </p>
              </div>
            </div>

            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-base font-bold ${
                isLiveLlm
                  ? "border-safe-border bg-safe-bg text-safe"
                  : "border-caution-border bg-caution-bg text-caution"
              }`}
            >
              {isLiveLlm ? (
                <Cpu className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <WifiOff className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isLiveLlm ? "Live LLM + Guard Mode" : "Offline Guard Mode"}
              </span>
            </div>
          </div>

          <p className="mt-5 max-w-[65ch] text-lg text-ink-muted">
            {capabilities.modeHint}
          </p>
        </header>

        <section
          aria-labelledby="core-flows-heading"
          className="rounded-2xl border border-paper-border bg-paper-card p-6 shadow-soft sm:p-8"
        >
          <h2
            id="core-flows-heading"
            className="text-xl font-bold text-ink sm:text-2xl"
          >
            Core Protection Modules
          </h2>
          <p className="mt-1 text-base text-ink-muted">
            Built for 65+ eyesight with zero-key local protection and optional
            cloud upgrades.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <article className="rounded-xl border border-paper-border bg-paper p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-safe-bg text-safe">
                  <Mic className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold text-ink">
                  Voice Inbox Check
                </h3>
              </div>
              <p className="mt-2.5 text-base text-ink-muted">
                Ask in Hindi or Hinglish about SMS and WhatsApp alerts for clear
                Surakshit, Pucca Nahi, or Dhokha guidance.
              </p>
            </article>

            <article className="rounded-xl border border-paper-border bg-paper p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-scam-bg text-scam">
                  <PhoneOff className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold text-ink">
                  Scam-Call Interrupter
                </h3>
              </div>
              <p className="mt-2.5 text-base text-ink-muted">
                Detects Digital Arrest, TRAI, and fake disconnection threats
                mid-call and triggers an immediate Red Shield warning.
              </p>
            </article>

            <article className="rounded-xl border border-paper-border bg-paper p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-safe-bg text-safe">
                  <ReceiptIndianRupee className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold text-ink">
                  Spoken-Consent Bills
                </h3>
              </div>
              <p className="mt-2.5 text-base text-ink-muted">
                Reads biller, amount, and due date aloud first. Payment proceeds
                only on explicit spoken confirmation.
              </p>
            </article>

            <article className="rounded-xl border border-paper-border bg-paper p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-caution-bg text-caution">
                  <Users className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold text-ink">
                  Family Escalation
                </h3>
              </div>
              <p className="mt-2.5 text-base text-ink-muted">
                Say &ldquo;Bete ko bhej do&rdquo; on any suspicious alert to log
                a clear summary card for a trusted family member.
              </p>
            </article>
          </div>
        </section>

        <footer className="rounded-2xl border border-paper-border bg-paper-linen px-6 py-4 text-base text-ink-muted">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Voice STT: <strong className="text-ink">{capabilities.sttProvider}</strong>{" "}
              · Voice TTS: <strong className="text-ink">{capabilities.ttsProvider}</strong>
            </span>
            <span>
              Health Endpoint:{" "}
              <code className="rounded bg-paper-card px-2 py-0.5 font-bold text-ink">
                GET /api/health
              </code>
            </span>
          </div>
        </footer>
      </div>
    </main>
  );
}
