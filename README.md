# Buzurg Suraksha

Voice-first Hindi and Hinglish digital safety companion for Indian senior citizens, protecting against SMS/WhatsApp scams, live Digital Arrest phone calls, and unsafe bill payments.

## Quick Start (Zero API Keys Required)

```bash
docker compose up --build
```

Open `http://localhost:3000`. No `.env` file or secret keys are required to run Buzurg Suraksha in Offline Guard Mode. Optional keys for Live LLM and cloud voice upgrades are documented in `.env.example`.

## Local Development

```bash
npm install
npm run dev
```

## Health Check

```bash
curl http://localhost:3000/api/health
```
