// Every sound is made here with Web Audio: no files. Off until asked for, and silent until a click or key press.
import type { Cue } from "./timing";

const key = "veyra-case-sound";

export function createSound(button: HTMLButtonElement, signal: AbortSignal) {
  let wanted = false;
  try { wanted = localStorage.getItem(key) === "on"; } catch { /* the choice lasts for this visit */ }
  let ctx: AudioContext | undefined, master: GainNode, bed: GainNode, noise: AudioBuffer;
  let sleep: ReturnType<typeof setTimeout> | undefined;

  const gain = (value: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.value = value; g.connect(to); return g; };
  const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode) => {
    const f = ctx!.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = q; f.connect(to); return f;
  };
  const loop = (to: AudioNode, offset: number) => { const s = ctx!.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, offset); };
  const tone = (frequency: number, to: AudioNode, type: OscillatorType = "sine") => {
    const o = ctx!.createOscillator(); o.type = type; o.frequency.value = frequency; o.connect(to); return o;
  };
  // Attack, then die away.
  const envelope = (at: number, peak: number, attack: number, length: number, to: AudioNode) => {
    const g = gain(0, to);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(.0001, at + length);
    return g;
  };
  const burst = (at: number, length: number, type: BiquadFilterType, frequency: number, q: number, peak: number, to: AudioNode) => {
    const s = ctx!.createBufferSource(); s.buffer = noise;
    s.connect(filter(type, frequency, q, envelope(at, peak, .004, length, to)));
    s.start(at, Math.random() * 3); s.stop(at + length);
  };

  const build = () => {
    ctx = new AudioContext();
    master = gain(0, ctx.destination);
    bed = gain(1, master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    // rain behind a closed window: the glass takes the top off it, and it swells a little
    loop(filter("highpass", 250, .5, filter("lowpass", 1100, .5, gain(.05, bed))), 0);
    const swell = gain(.035, bed);
    loop(filter("bandpass", 480, .6, swell), 1.7);
    const depth = ctx.createGain(); depth.gain.value = .012; depth.connect(swell.gain);
    tone(.13, depth).start();
    // the room
    tone(55, gain(.04, bed)).start();
    tone(110.4, gain(.012, bed)).start();
  };

  const fade = (to: number, seconds: number) => {
    const g = master.gain, now = ctx!.currentTime;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(to, now + seconds);
  };
  const start = () => {
    if (!wanted || document.hidden) return;
    if (!ctx) build();
    clearTimeout(sleep);
    void ctx!.resume();
    fade(1, 1.5);
  };
  const stop = () => {
    if (!ctx) return;
    fade(0, .35);
    clearTimeout(sleep);
    sleep = setTimeout(() => void ctx!.suspend(), 450);
  };

  const show = () => button.setAttribute("aria-checked", String(wanted));
  show();
  button.addEventListener("click", () => {
    wanted = !wanted;
    try { localStorage.setItem(key, wanted ? "on" : "off"); } catch { /* as above */ }
    show();
    if (!wanted) return stop();
    start();
    // the torch switch, past the fade so it is heard
    const now = ctx!.currentTime;
    burst(now + .01, .018, "bandpass", 2600, 4, .22, ctx!.destination);
    burst(now + .05, .03, "bandpass", 1300, 3, .13, ctx!.destination);
  }, { signal });
  // A remembered "on" waits for the first click or key press; the button handles its own.
  const wake = (event: Event) => {
    if (button.contains(event.target as Node) || (event as KeyboardEvent).key === "Escape") return;
    if (ctx?.state !== "running") start();
  };
  for (const type of ["pointerup", "click", "keydown"]) addEventListener(type, wake, { signal, capture: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (ctx) start(); }, { signal });

  return {
    play(cue: Cue | "thud") {
      if (!wanted || !ctx || document.hidden) return;
      const now = ctx.currentTime;
      if (cue === "rustle") {
        for (let i = 0; i < 5; i++) burst(now + i * .08 + Math.random() * .03, .08, "bandpass", 3000 + Math.random() * 2500, .8, .07, bed);
      } else if (cue === "thud") {
        const low = tone(100, envelope(now, .35, .008, .45, bed));
        low.frequency.exponentialRampToValueAtTime(38, now + .3); low.start(now); low.stop(now + .45);
        burst(now, .08, "lowpass", 220, .7, .25, bed);
      } else if (cue === "strings") {
        const string = tone(98, filter("bandpass", 900, 2, envelope(now, .11, .85, 1.15, bed)), "sawtooth");
        string.frequency.exponentialRampToValueAtTime(294, now + 1); string.start(now); string.stop(now + 1.15);
      } else {
        // about a second of near silence
        bed.gain.cancelScheduledValues(now);
        bed.gain.setTargetAtTime(.03, now, .05);
        bed.gain.setTargetAtTime(1, now + 1.1, .25);
      }
    },
    dispose() {
      clearTimeout(sleep);
      if (!ctx) return;
      fade(0, .2);
      const closing = ctx;
      setTimeout(() => void closing.close(), 250);
    },
  };
}
