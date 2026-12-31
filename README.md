# Vital View

**A patient's chart as a spoken briefing of a minute or less, then answers to questions about it, by voice or typing.**

A doctor running late has a minute to take in years of notes. Vital View reads out what matters first: why the patient is here, which results sit outside their range, what they take, what they're allergic to, and when they were last seen. Every sentence links back to the part of the chart it came from.

> **Sample data only.** All 82 patients are made up. This is a demo, not a medical device, and nothing in it is medical advice.

## What it does

- **Briefing.** Written from the open chart, read aloud by the browser's own voice, with the current line highlighted. Tap any line to hear it from there.
- **Questions.** "What's out of range?", "Is she taking metformin?", "Any allergies?" You can speak or type. It answers from the chart, says when the chart doesn't have it, and hands questions about what to do back to the doctor.
- **Things to check.** Lab results outside the range printed beside them, blood pressure where either number reaches 130/80, and a medicine that matches a listed allergy, such as ibuprofen with an aspirin allergy.
- **Search.** By name, condition or medicine, spoken or typed.

Fixed rules in the browser write the briefing and the answers. The demo uses no AI model, no server and no key.

## Run it

You need Node 22.

```bash
npm --prefix frontend install
npm run dev
```

Open http://localhost:5173.

### With an AI model (optional)

The FastAPI backend can have an OpenAI model write the briefing and an ElevenLabs voice read it. Both cost money on your own account.

```bash
npm install
pip install -r backend/requirements.txt
npm run dev:full
```

| Setting | What it switches on |
| --- | --- |
| `OPENAI_API_KEY` | A button on each patient that has a model write the briefing |
| `OPENAI_MODEL` | Another model. The default is `gpt-6-luna` |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | Briefings read by that ElevenLabs voice |

The backend compares the model's text with the chart. If it has a number or a known medicine that the chart doesn't, the briefing is dropped and the page says why. That catches invented figures, not every kind of mistake. The tests stand in for both services, so this path hasn't been tried against the real ones.

API docs are at http://localhost:8000/docs.

## Privacy and security

**Don't put real patient data in this.** It isn't HIPAA compliant: there's no sign-in, no access control, no audit log and no encryption of its own.

What the code does do:

- The demo page sends the chart nowhere. It has no analytics, and a test checks that it makes no outside requests.
- Voice input uses the browser's speech recognition. Some browsers, Chrome included, send that audio to their own server. The page says so next to the microphone.
- With a model switched on, the name, record number, date of birth, phone, address and doctors' names are left out of what goes to OpenAI. Ages, dates, conditions, medicines and results are sent. ElevenLabs gets the whole briefing, name included.
- The backend has no sign-in, so it belongs on your own machine only.

## How it's built

| Part | Where |
| --- | --- |
| Page: React, TypeScript, Vite | `frontend/src` |
| Rules for checks, briefing and questions, with no React in them | `frontend/src/chart` |
| Voice in and out: the browser's speech recognition and speech | `frontend/src/voice` |
| Optional backend: Python, FastAPI | `backend/app` |
| The made-up charts, used by both | `data/patients.json` |

## Tests

```bash
cd frontend && npm run typecheck && npm test    # rules, against all 82 charts
npm run build && npm run build:backend && npx playwright install && npm run e2e    # laptop, Android and iPhone sizes
cd ../backend && pip install -r requirements-dev.txt && pytest
```

GitHub Actions runs all of them on every pull request. On `main` it also publishes the page to GitHub Pages, once **Settings > Pages > Source** is set to **GitHub Actions**.

## Who made it

Built in August 2025, as Co MD, by [jmcder000](https://github.com/jmcder000), [Joseph Oladokun](https://github.com/Godskid89), [Megh Dedhia](https://github.com/m11dedhia), [Shram Kadia](https://github.com/Shram007) and [Tanvi Bhardwaj](https://github.com/TanviBhardwaj24).
