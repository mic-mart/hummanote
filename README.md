# Voice Quest

A single-user, browser-based **pitch & speaking-voice trainer**. Match pitch,
sing, and — the real goal — develop a relaxed, resonant speaking voice.

The shipped app is one self-contained **`index.html`**: vanilla JS, Canvas, and
the Web Audio API, with **zero runtime dependencies**. Everything below is
dev-time tooling only; none of it is bundled into the deployed file.

## Features

- **Play** — a 20-level singing ladder (sustain → pitch match → steps → slides →
  leaps & short melodies → an octave boss). Each pitch target plays as a
  reference tone first; you're scored 1–3 stars on accuracy and steadiness.
- **Speak** — the primary goal. Its own exercise set for a settled, low-effort
  speaking voice: calibrate a **speaking pitch anchor**, resonance warmups
  (humming / straw phonation), a **read-aloud drift monitor** using embedded
  public-domain passages, and expressive-but-grounded practice.
- **Listen** — a live tuner (note, octave, Hz, cents, needle) that tracks your
  highest and lowest notes ever, confidence-gated so a cough can't set a record.
- **Progress** — a level map with locked / unlocked / completed states, singing
  and speaking tracked separately.

All data lives in **`localStorage`** on your device — no accounts, no servers,
no network calls. The save is schema-versioned and migrated so updates won't
corrupt existing progress. Settings include a mute toggle, adjustable reference
pitch, and a **Reset progress** action with a confirm step.

> **Honesty note:** Speak mode measures pitch and simple audio proxies. It
> cannot sense larynx height or throat tension directly and never claims to —
> upward pitch drift is presented as a *proxy* for rising effort, a biofeedback
> mirror. The physical technique does the real work; for persistent throat
> tightness, see a voice-focused SLP or voice coach.

## Requirements

- The microphone only works over **https or `localhost`** (a secure context).
- **Headphones are recommended** so the mic doesn't hear the reference tones.

## Develop

Uses [Bun](https://bun.sh).

```sh
bun install          # installs dev-only deps (happy-dom for the tests)
bun run dev          # serves the folder at http://localhost:3000
bun test             # runs the unit + DOM tests (bun's built-in runner)
```

Open the `localhost` URL that `bun run dev` prints — a secure context, so the
mic works. Then click **Start** and allow microphone access.

### Tests

`tests/pitch.test.ts` runs under Bun's built-in test runner with a headless DOM
(happy-dom). It covers:

- the autocorrelation detector on a synthetic 440 Hz sine (within ~1 Hz),
- note conversion (440 Hz → A4 ~0 cents, sharp → positive cents, octave
  invariance of the note name),
- a DOM smoke test that loads `index.html`, asserts the start button, both mode
  buttons, and the canvas exist, and that switching modes toggles screen state.

The pure functions (`freqToMidi`, `midiToFreq`, `freqToNote`, `centsToPitchClass`,
`autoCorrelate`, …) are published on `globalThis` and kept free of DOM/audio
dependencies so they can be tested in isolation; all DOM and `AudioContext`
setup is guarded so evaluating the script in a headless DOM never throws.

## Deploy (Netlify)

The app is static — `netlify.toml` publishes the repo root with **no build
step** and sets `Permissions-Policy: microphone=(self)` so the mic works on the
deployed origin.

Two options:

1. **CI/CD via GitHub Actions (default).** `.github/workflows/ci.yml` runs
   `bun install && bun test` on every push and PR. On pushes to `main`, after
   tests pass, it deploys with the Netlify CLI. Set two repo secrets:
   - `NETLIFY_AUTH_TOKEN`
   - `NETLIFY_SITE_ID`

2. **Netlify Git integration (simpler alternative).** Connect the repo to
   Netlify and let it deploy on push; use Actions only to run tests. If you go
   this route you can drop the `deploy` job from the workflow.

Passing tests are a required gate before the deploy job runs.

A stable Netlify origin is what lets the browser remember your mic-permission
grant and keep `localStorage` across sessions.

## Repo layout

```
index.html                 the entire app — the only file deployed
package.json               scripts + dev-only deps (no runtime deps)
tests/pitch.test.ts        unit + DOM tests (bun test)
netlify.toml               static publish + microphone header
.github/workflows/ci.yml   CI (test) + CD (deploy on main)
reading-passages.md         source text for the embedded Speak passages
README.md
.gitignore
```

## Stretch goals (intentionally deferred from V1)

- A spectral-brightness "tension"/resonance meter (formant-aware feedback).
- A dedicated pitch-stability meter with historical trend graphs.
- Recording and playback of attempts (IndexedDB) for A/B comparison.
- Richer reference-pitch / temperament options and non-major scales.
- More Speak exercises (messa di voce, pitch glides on text, prosody drills).
- Streak calendars and daily-practice reminders.
