import { test, expect, beforeAll } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const HTML = readFileSync(join(__dirname, "..", "index.html"), "utf8");

// Pull the inline scripts and the body markup out of the single-file app so we
// can evaluate them inside a headless DOM. The pure DSP functions attach
// themselves to globalThis; the app script wires up the DOM and boots.
const scripts = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const bodyInner = (HTML.match(/<body[^>]*>([\s\S]*)<\/body>/) as RegExpMatchArray)[1]
  .replace(/<script>[\s\S]*?<\/script>/g, "");

beforeAll(() => {
  GlobalRegistrator.register();
  document.body.innerHTML = bodyInner;
  document.body.setAttribute("data-screen", "home");
  // Evaluate in global scope so the IIFEs can publish onto globalThis.
  const run = (0, eval);
  for (const s of scripts) run(s);
});

// convenience typed handles onto the exported pure functions
const g = globalThis as any;

/* ---------------- detector ---------------- */

function sine(freq: number, rate: number, n: number): Float32Array {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) b[i] = Math.sin((2 * Math.PI * freq * i) / rate);
  return b;
}

test("autoCorrelate finds a 440 Hz sine within ~1 Hz", () => {
  const buf = sine(440, 44100, 2048);
  const f = g.autoCorrelate(buf, 44100);
  expect(Math.abs(f - 440)).toBeLessThan(1);
});

test("autoCorrelate finds a 220 Hz sine within ~1 Hz", () => {
  const buf = sine(220, 44100, 2048);
  const f = g.autoCorrelate(buf, 44100);
  expect(Math.abs(f - 220)).toBeLessThan(1);
});

test("autoCorrelate reports unvoiced (-1) on near silence", () => {
  const buf = new Float32Array(2048); // all zeros
  expect(g.autoCorrelate(buf, 44100)).toBe(-1);
});

/* ---------------- note conversion ---------------- */

test("440 Hz maps to A4 near zero cents", () => {
  const n = g.freqToNote(440);
  expect(n.name).toBe("A");
  expect(n.oct).toBe(4);
  expect(Math.abs(n.cents)).toBeLessThanOrEqual(1);
});

test("a few cents sharp reports positive cents", () => {
  const sharp = 440 * Math.pow(2, 6 / 1200); // +6 cents
  const n = g.freqToNote(sharp);
  expect(n.name).toBe("A");
  expect(n.cents).toBeGreaterThan(0);
});

test("an octave up keeps the same note name", () => {
  expect(g.freqToNote(880).name).toBe("A");
  expect(g.freqToNote(880).oct).toBe(5);
});

test("freqToMidi and midiToFreq round-trip", () => {
  expect(g.midiToFreq(69)).toBeCloseTo(440, 5);
  expect(g.freqToMidi(440)).toBeCloseTo(69, 5);
});

test("centsToPitchClass matches any octave of the target", () => {
  // singing A3 (220 Hz) against a target pitch class of A (midi 69) => ~0 cents
  expect(Math.abs(g.centsToPitchClass(220, 69))).toBeLessThan(1);
});

/* ---------------- DOM smoke test ---------------- */

test("key elements exist and mode switching toggles screen state", () => {
  // start button + both mode buttons + the canvas
  expect(document.getElementById("mic0")).not.toBeNull(); // start listening
  expect(document.querySelector('nav [data-go="play"]')).not.toBeNull();
  expect(document.querySelector('nav [data-go="listen"]')).not.toBeNull();
  expect(document.getElementById("trace")).not.toBeNull(); // canvas

  // switching modes updates the active screen
  expect(document.body.getAttribute("data-screen")).toBe("home");
  (document.querySelector('nav [data-go="listen"]') as HTMLElement).click();
  expect(document.body.getAttribute("data-screen")).toBe("listen");
  (document.querySelector('nav [data-go="speak"]') as HTMLElement).click();
  expect(document.body.getAttribute("data-screen")).toBe("speak");
});
