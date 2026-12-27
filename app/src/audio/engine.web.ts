import { Asset } from 'expo-asset';

import type { SoundId } from './sounds';

const FILES: Record<SoundId, number> = {
  rain: require('../../assets/sounds/web/rain.mp3'),
  wind: require('../../assets/sounds/web/wind.mp3'),
  sea: require('../../assets/sounds/web/sea.mp3'),
  thunder: require('../../assets/sounds/web/thunder.mp3'),
  river: require('../../assets/sounds/web/river.mp3'),
  fire: require('../../assets/sounds/web/fire.mp3'),
  crickets: require('../../assets/sounds/web/crickets.mp3'),
  fan: require('../../assets/sounds/web/fan.mp3'),
  brown: require('../../assets/sounds/web/brown.mp3'),
};

const LOOP_SECONDS = 48; // see scripts/make-sleep-sounds.py
type Voice = { gain: GainNode; source?: AudioBufferSourceNode };

/** Browser preview playback, with the same interface as engine.ts. */
class Engine {
  onTick: () => void = () => {};
  onHold: (held: boolean) => void = () => {};
  resume() {}
  stayAwake(_ms: number) {}
  letSleep() {}

  private ctx: AudioContext | null = null;
  private voices = new Map<SoundId, Voice>();
  private buffers = new Map<SoundId, Promise<AudioBuffer>>();
  private timer: ReturnType<typeof setInterval> | null = null;

  sync(levels: Map<SoundId, number>) {
    if (levels.size) {
      this.ctx ??= new AudioContext();
      this.ctx.resume();
      this.timer ??= setInterval(() => this.onTick(), 1000);
    } else if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const ctx = this.ctx;
    if (!ctx) return;
    for (const [id, level] of levels) {
      let voice = this.voices.get(id);
      if (!voice) {
        voice = { gain: ctx.createGain() };
        voice.gain.gain.value = 0;
        voice.gain.connect(ctx.destination);
        this.voices.set(id, voice);
        this.start(ctx, id, voice);
      }
      voice.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.15);
    }
    for (const [id, voice] of [...this.voices]) {
      if (levels.has(id)) continue;
      this.voices.delete(id);
      voice.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      setTimeout(() => {
        voice.source?.stop();
        voice.gain.disconnect();
      }, 700);
    }
  }

  private async start(ctx: AudioContext, id: SoundId, voice: Voice) {
    let buffer = this.buffers.get(id);
    if (!buffer) {
      buffer = fetch(Asset.fromModule(FILES[id]).uri)
        .then((r) => {
          if (!r.ok) throw new Error(`sound ${id}: ${r.status}`);
          return r.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data));
      this.buffers.set(id, buffer);
    }
    try {
      const source = ctx.createBufferSource();
      source.buffer = await buffer;
      if (this.voices.get(id) !== voice) return;
      source.loop = true;
      source.loopStart = 0.5;
      source.loopEnd = 0.5 + LOOP_SECONDS;
      source.connect(voice.gain);
      source.start(0, 0.5 + Math.random() * (LOOP_SECONDS - 1));
      voice.source = source;
    } catch (error) {
      console.warn(error);
      this.buffers.delete(id);
      this.voices.delete(id);
    }
  }
}

export const engine = new Engine();
