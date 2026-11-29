<div align="center">

<img src="./public/pristine-logo.png" alt="PRISTINE Logo" width="220" />

<br />

**A calm, voice-first Hindi and Hinglish safety companion that shields Indian senior citizens from SMS/WhatsApp scams, live Digital Arrest calls, and unsafe bill payments.**

[![Next.js 15](https://img.shields.io/badge/Next.js-15-0A2540?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-003BB5?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Docker Ready](https://img.shields.io/badge/Docker-Zero--Key%20Startup-14532D?style=flat-square&logo=docker)](./docker-compose.yml)
[![Tests](https://img.shields.io/badge/Vitest-65%20Passing-14532D?style=flat-square&logo=vitest)](./src/__tests__)
[![Accessibility](https://img.shields.io/badge/Accessibility-WCAG%20AAA%20Contrast-0A2540?style=flat-square)](./src/app/globals.css)

[Quick Start](#quick-start-zero-api-keys) · [Core Voice Flows](#core-voice-flows) · [Architecture](#architecture) · [60-Second Judge Tour](#60-second-judge-tour) · [API Reference](#api-reference)

</div>

---

## Why PRISTINE

Over 15 crore Indian senior citizens now use smartphones for pensions, utility bills, and family WhatsApp groups, yet digital safety tools still rely on small English text, multi-step menus, and typing. Scammers exploit that friction with tonight electricity cutoff threats, fake SBI PAN-KYC links, viral stop-insulin forwards, and terrifying "Digital Arrest" phone calls.

**PRISTINE replaces typing, tapping, and guesswork with one clear Hindi voice companion:**

- **Built for 65+ eyesight**: Crisp off-white canvas (`#F8FAFC`), deep navy ink (`#0A2540`, `>14:1` contrast), royal cobalt primary controls (`#003BB5`), restrained chartreuse highlights (`#E4F65B`), `Fraunces` + `Plus Jakarta Sans` + `Noto Sans Devanagari` typography, `A / A+` text scaling (`20px` to `26px`), and a single `128px` Speak / Stop toggle button (`Space` shortcut).
- **Collapsible 3-mode workspace**: Pairs the Senior Companion on the left with a built-in **Simulated Senior's Phone** on the right (pre-loaded with 6 realistic Indian SMS/WhatsApp alerts and 3 phone-line audio calls). Minimize or maximize either panel in one click to switch between a serene centered senior view and a side-by-side judge testbench.
- **Zero-key resilience**: Runs 100% end to end via `docker compose up` with **no `.env` file and no secret keys**, powered by a deterministic Indian scam rule engine, browser `hi-IN` Web Speech API, Web Audio alert chimes, and self-hosted telephony WAV fixtures. Adding optional API keys upgrades seamlessly to Live LLM + Cloud Voice Mode.

---

## Quick Start (Zero API Keys)

```bash
git clone https://github.com/xyron24/buzz.git
cd buzz
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)** for the editorial Home Page, or jump straight to **[http://localhost:3000/app](http://localhost:3000/app)** for the live Voice Companion & Simulated Senior's Phone.

> **Zero-Key Guarantee:** You do **not** need to create a `.env` file or supply Gemini, OpenAI, or voice keys. `docker-compose.yml` uses safe `${VAR:-}` defaults and starts immediately in **Offline Guard Mode** with all four flows active.

### Run Locally Without Docker

```bash
npm install
npm run dev
```

Verify the running service anytime:

```bash
curl http://localhost:3000/api/health
```

---

## Core Voice Flows

### 1. Voice Inbox Check (SMS & WhatsApp)
Six pre-loaded realistic Indian messages sit inside the Simulated Senior's Phone (plus a **`+ Test Custom Message`** dialog for any novel message):

| Message | Channel & Sender | Expected Verdict | Key Signals Caught |
|---|---|---|---|
| Fake SBI YONO PAN-KYC block | SMS (`+91 98312 44019`) | **RED (`DHOKHA`)** | Personal 10-digit sender spoofing SBI, `bit.ly` shortener, 8 PM freeze panic, OTP demand |
| MSEDCL 9:30 PM power cutoff | WhatsApp (`+91 82400 11928`) | **RED (`DHOKHA`)** | Tonight disconnection panic, personal mobile helpline, `QuickSupport` screen-share trap |
| AIIMS 3-day diabetes cure | WhatsApp (`Forwarded many times`) | **RED (`DHOKHA`)** | Viral miracle claim urging senior to stop prescribed insulin and doctor's tablets |
| Genuine MSEDCL bill (`₹1,420`) | SMS (`JX-MSEDCL-S`) | **GREEN (`SURAKSHIT`)** | Official TRAI DLT `-S` service header, consumer number, zero link/OTP pressure, payable bill |
| Genuine EPFO pension (`₹14,500`) | SMS (`AD-EPFOHO-G`) | **GREEN (`SURAKSHIT`)** | Official `-G` government header, masked account digits, informational credit notice |
| Courier slot reschedule | SMS (`VD-DLHVRY`) | **AMBER (`PAKKA_NAHI`)** | Plausible delivery alert, but non-standard tracking domain (`dlhvry-slot-india.in`) |

Tap the cobalt **Speak** button (or press `Space`, or tap a 1-tap spoken prompt chip) and ask in Hindi or Hinglish:
> *"Yeh bijli wala message asli hai kya?"*

PRISTINE resolves the message, evaluates it, plays a verdict-specific Web Audio tone, displays a high-contrast traffic-light card (Green / Red / Amber), and speaks the explanation aloud in calm, respectful Hindi (`Aap` register).

### 2. Live Scam-Call Interrupter
Open the **Call Test** tab and click **Simulate Incoming Call** (or test **Act as Scammer (Live Mic Test)**):

- Plays a committed, 8 kHz phone-line bandpass-filtered Hindi audio clip (`public/audio/scam-call-digital-arrest.wav`) of a Mumbai Cyber Crime / TRAI / Aadhaar parcel Digital Arrest scammer.
- Monitors the live rolling transcript continuously. Mid-sentence (under 7 seconds, before the Rs. 50,000 transfer demand), PRISTINE automatically **pauses the call audio**, sounds an urgent three-pulse alert, auto-expands if minimized, slams a full-screen **Red Suraksha Shield** over the screen, and speaks firmly in Hindi:
  > *"रुकिए! यह नकली कॉल है। पुलिस, सीबीआई या ट्राई फोन पर कभी पैसे नहीं मांगती और डिजिटल अरेस्ट जैसी कोई कानूनी चीज़ नहीं होती। तुरंत कॉल काट दीजिए।"*
- Includes a **Benign Family Call** control scenario (`Rohan (Beta)`) proving zero false-positive interruptions.

### 3. Strict Two-Step Spoken-Consent Bill Payment
Ask *"Bijli ka bill bhar do"* (or tap **Pay Verified Bill** on the genuine ₹1,420 MSEDCL alert):

1. **Step 1 (Read-Back)**: Displays and speaks aloud the exact biller (`MSEDCL`), Consumer No. (`2801944102`), Amount (`₹1,420`), and Due Date (`05 Dec 2026`) while holding `₹0 Moved Yet`.
2. **Step 2 (Explicit Consent Gate)**: Saying *"Baad mein"*, *"Nahi, ruko"*, *"Haan... nahi baad mein"*, *"Shayad"*, silence, or low-confidence speech cancels safely with zero deduction. Only an explicit affirmative (*"Haan, pay kar do"* / *"Yes, pay"*) backed by the Step 1 read-back nonce executes `/api/pay-bill` and generates a verified `BBPS-DEMO-*` receipt.
3. Scam, uncertain, and non-bill messages are hard-blocked on the server (`HTTP 403`).

### 4. Voice Family Escalation ("Bete ko bhejo") & History
On any Red (`DHOKHA`) or Amber (`PAKKA_NAHI`) message or blocked scam call, say *"Bete ko bhej do"* (or tap **Send to Family**):

- Generates a crisp bilingual summary card inside **Rohan (Beta)'s Family Log** (Tab 3) with matched red flags, `"No OTP / Money Shared"` reassurance, a ready-to-open `https://wa.me/?text=...` WhatsApp share link, and optional `FAMILY_WEBHOOK_URL` delivery.
- Persists the last 10 safety checks, blocked calls, and demo bill receipts in `localStorage` with 1-tap Hindi audio replay.

---

## Architecture

Single full-stack Next.js 15 container (`output: "standalone"`, port `3000`) for fast `docker compose up`, zero CORS failure modes, and identical local/cloud deployment.

```mermaid
flowchart LR
  UI["3-Mode Browser Workspace\n(Senior Companion + Collapsible Test Phone)"] --> Voice["Voice I/O Adapter\nWeb Speech hi-IN + speechSynthesis\n(Optional Deepgram/Whisper + Sarvam/ElevenLabs)"]
  UI --> API["Next.js App Router API\n/api/health  /api/analyse\n/api/pay-bill  /api/escalate"]
  API --> Resolver["Hindi / Hinglish Resolver\nDevanagari Normalization + Intent & Disambiguation"]
  Resolver --> L1["Layer 1: Deterministic Indian Scam Engine\nALWAYS ON - Zero API Keys\n(Digital Arrest, DLT Headers, URLs, OTP/APK, Health)"]
  L1 --> L2["Layer 2: Optional LLM Analyser\nGemini / OpenAI (4s Timeout + Fallback)"]
  L2 --> Lock["Non-Downgrade Safety Lock\nLLM can raise risk, never mark Layer 1 DHOKHA safe"]
  API --> Gate["Two-Step Spoken-Consent Machine\nRead-Back Nonce + Strict Affirmative Validator"]
```

### Dual-Mode Resilience & Safety Invariants

| Capability | Offline Guard Mode (Default, Zero Keys) | Live LLM + Cloud Voice Mode (Optional `.env`) |
|---|---|---|
| Message & Scam Analysis | Layer 1 weighted Indian rule scorer + respectful Hindi composer | Layer 1 + Gemini (`gemini-2.5-flash`) or OpenAI (`gpt-4o-mini`) JSON analysis |
| Non-Downgrade Safety Lock | Enforced deterministically | Active: LLM can elevate risk, never downgrade a Layer 1 `DHOKHA` or unverified link to `SURAKSHIT` |
| Outage / Timeout Handling | Zero external calls | 4-second `AbortController` timeout falls back cleanly to Layer 1 |
| Voice Input (STT) | Browser `SpeechRecognition` (`hi-IN`) + 1-tap spoken prompt chips | Optional `/api/transcribe` (Deepgram Nova-2 / OpenAI Whisper) |
| Voice Output (TTS) | Browser `speechSynthesis` (`hi-IN`, `0.88x`) + Web Audio chimes | Optional `/api/speak` (Sarvam Bulbul `hi-IN` / ElevenLabs) with browser fallback |
| Live Scam Call Audio | Self-hosted telephony WAV clips in `public/audio/` | Same deterministic zero-latency local playback + live mic scammer test |

---

## 60-Second Judge Tour

The right-hand Testbench includes a built-in **60-Second Judge Tour** strip (also reachable via keyboard shortcuts when not typing in a field):

| Shortcut | Step | What to Observe |
|---|---|---|
| `1` | **Scam SMS** | Checks the WhatsApp MSEDCL 9:30 PM disconnection + `QuickSupport` scam -> Red `DHOKHA` card + Hindi warning |
| `2` | **Scam Call** | Opens **Call Test** -> click **Simulate Incoming Call** -> pauses mid-sentence (~6.5s) with full-screen **Red Shield** |
| `3` | **Pay Bill** | Opens genuine ₹1,420 MSEDCL bill read-back -> try *"Baad mein"* (cancels safely), then *"Haan, pay kar do"* (`BBPS-DEMO-*` receipt) |
| `4` | **Alert Beta** | Sends a flagged alert to **Rohan (Beta)'s Family Log** with WhatsApp share link & spoken Hindi reassurance |
| `Space` | **Speak / Stop** | Toggles the single giant microphone button (same button starts and stops) |
| `Escape` | **Stop / Close** | Stops live speech/audio or dismisses open modals and drawers |

---

## API Reference

| Endpoint | Method | Purpose | Zero-Key Behavior |
|---|---|---|---|
| `/api/health` | `GET` | Reports active engine mode (`offline-guard` / `live-llm`) and voice capabilities without leaking secrets | Returns `200 OK` with `zeroKeyReady: true` |
| `/api/analyse` | `POST` | Resolves Hindi/Hinglish utterances and runs Layer 1 + optional Layer 2 analysis | Runs deterministic Layer 1 engine |
| `/api/pay-bill` | `POST` | Enforces server-side `SURAKSHIT` bill check, Step 1 read-back nonce, and strict spoken consent | Returns `CANCELLED`, `PAID` (`BBPS-DEMO-*`), or `403` on scams |
| `/api/escalate` | `POST` | Generates bilingual `FamilyAlert` payload, `wa.me` share URL, and optional webhook POST | Returns alert card + WhatsApp deep link |
| `/api/transcribe` | `POST` | Optional cloud STT (Deepgram / OpenAI Whisper) | Returns `{ fallbackToBrowser: true }` cleanly |
| `/api/speak` | `POST` | Optional cloud Hindi TTS (Sarvam / ElevenLabs) | Returns `{ fallbackToBrowser: true }` cleanly |

Example request:

```bash
curl -s -X POST http://localhost:3000/api/analyse \
  -H "Content-Type: application/json" \
  -d '{"utterance":"Yeh bijli wala message asli hai kya?"}'
```

---

## Optional Environment Variables

Copy `.env.example` to `.env` **only** if you want to enable optional cloud upgrades:

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | No | Enables Layer 2 deep analysis via Gemini (`gemini-2.5-flash`) |
| `OPENAI_API_KEY` | No | Enables Layer 2 fallback via OpenAI (`gpt-4o-mini`) and Whisper STT |
| `DEEPGRAM_API_KEY` | No | Upgrades speech recognition to Deepgram Nova-2 Hindi |
| `SARVAM_API_KEY` | No | Upgrades Hindi speech synthesis to Sarvam AI Bulbul (`hi-IN`) |
| `ELEVENLABS_API_KEY` | No | Alternative cloud multilingual TTS provider |
| `FAMILY_WEBHOOK_URL` | No | Optional HTTP POST webhook receiving JSON payloads on family escalation |

---

## Project Structure

```text
pristine/
├── Dockerfile                      # Multi-stage node:22-alpine standalone build
├── docker-compose.yml              # Single-command startup on port 3000 (zero .env needed)
├── .env.example                    # Optional API key documentation
├── public/
│   ├── pristine-logo.png           # PRISTINE full transparent brand lockup
│   ├── pristine-mark.png           # PRISTINE circular emblem for navbar & favicon
│   ├── images/                     # Editorial hero & CTA photography
│   └── audio/                      # 8kHz telephony-filtered Hindi call fixtures
├── scripts/
│   └── generate_scam_audio.py      # Reproducible telephony bandpass WAV generator
└── src/
    ├── app/
    │   ├── api/                    # health, analyse, pay-bill, escalate, transcribe, speak
    │   ├── app/                    # /app route: live Voice Companion & Simulated Phone
    │   ├── globals.css             # Off-white, cobalt & chartreuse tokens, WCAG AAA focus
    │   ├── icon.png                # PRISTINE browser favicon
    │   ├── layout.tsx              # Fraunces + Plus Jakarta Sans + Noto Sans Devanagari
    │   └── page.tsx                # / route: multilingual editorial Home Page
    ├── components/                 # LandingPage, HeroVoicePreview, WorkspaceShell,
    │                               # CompanionPanel, SimulatedPhone, VerdictCard,
    │                               # IncomingCallSimulator, RedShieldOverlay, BillConsentCard,
    │                               # FamilyAlertLog, HistoryDrawer, QuickVoiceChips
    ├── data/                       # 6 seeded Indian messages + 3 call scenarios
    ├── hooks/                      # useVoiceIO (Web Speech hi-IN + speechSynthesis + cloud fallback)
    ├── lib/                        # resolver, scamEngine, llmAnalyser, callMonitor,
    │                               # consentMachine, soundEffects, copy, env
    ├── types/                      # Shared TypeScript safety domain contracts
    └── __tests__/                  # 7 Vitest suites (65 passing tests)
```

---

## Testing & Verification

```bash
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm run lint        # ESLint check (0 warnings, 0 errors)
npm test            # 65 Vitest unit & API contract tests across 7 suites
npm run build       # Production Next.js standalone build
```

Test suites cover:
- `health.test.ts`: Zero-key mode detection, provider priority, and secret non-leakage.
- `resolver.test.ts`: Devanagari/Hinglish/English normalization, electricity scam vs genuine bill disambiguation, custom messages, and strict consent negation priority.
- `scamEngine.test.ts`: All 6 seeded messages, 8 unseen real-world Indian scam patterns, genuine TRAI DLT alerts, fail-toward-caution, LLM outage fallback, and non-downgrade safety lock.
- `voiceRoutes.test.ts`: Zero-key browser fallbacks and validation on `/api/transcribe` and `/api/speak`.
- `callMonitor.test.ts`: Benign call zero-false-positive verification and mid-sentence Digital Arrest / QuickSupport interruption under 8 seconds.
- `consentMachine.test.ts`: Strict Step 1 read-back nonce enforcement, HTTP 403 scam blocking, safe cancellation on `"Baad mein"` / hesitation / low ASR confidence, and `BBPS-DEMO-*` receipt issuance.
- `escalate.test.ts`: Bilingual family alert generation, WhatsApp deep links, and scam-call alert formatting.
