import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { sleepLock } from '../../modules/sleep-lock';
import type { SoundId } from './sounds';

const FILES: Record<SoundId, number> = {
  rain: require('../../assets/sounds/rain.ogg'),
  wind: require('../../assets/sounds/wind.ogg'),
  sea: require('../../assets/sounds/sea.ogg'),
  thunder: require('../../assets/sounds/thunder.ogg'),
  river: require('../../assets/sounds/river.ogg'),
  fire: require('../../assets/sounds/fire.ogg'),
  crickets: require('../../assets/sounds/crickets.ogg'),
  fan: require('../../assets/sounds/fan.ogg'),
  brown: require('../../assets/sounds/brown.ogg'),
};

/**
 * Phone playback. One of the players, the lead, owns the lock-screen controls:
 * Android keeps the app's audio alive with the screen off only through it.
 */
class Engine {
  /** Called about once a second while playing, also with the screen off (JS timers stop there). */
  onTick: () => void = () => {};
  /** Paused (true) or resumed (false) from outside the app: lock screen, headset or a phone call. */
  onHold: (held: boolean) => void = () => {};

  private players = new Map<SoundId, AudioPlayer>();
  private lead: SoundId | null = null;
  private leadPlaying = false;
  private held = false;
  private configured = false;

  /** Make the playing set match `levels` (volume 0 to 1 per sound). */
  sync(levels: Map<SoundId, number>) {
    if (levels.size === 0) this.held = false;
    if (levels.size && !this.configured) {
      this.configured = true;
      setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
    }
    // Choose the next lead before the old one goes, so the service never stops in between
    if (levels.size && (!this.lead || !levels.has(this.lead))) {
      const next = [...levels.keys()][0];
      this.ensure(next, levels.get(next)!);
      this.lead = next;
      this.leadPlaying = false;
      this.players.get(next)!.setActiveForLockScreen(true, { title: 'أصوات النوم', artist: 'يومي' });
    }
    for (const [id, level] of levels) this.ensure(id, level);
    for (const [id, player] of [...this.players]) {
      if (levels.has(id)) continue;
      if (id === this.lead) {
        player.clearLockScreenControls();
        this.lead = null;
      }
      this.players.delete(id);
      player.pause();
      player.remove();
    }
  }

  /** Continue after an outside pause. */
  resume() {
    this.held = false;
    this.players.forEach((player) => player.play());
  }

  /** Let the sound go on with the screen off, for at most `ms`. */
  stayAwake(ms: number) {
    sleepLock?.acquire(ms);
  }

  letSleep() {
    sleepLock?.release();
  }

  private follow(playing: boolean, buffering: boolean) {
    if (playing === this.leadPlaying || (!playing && buffering)) return;
    this.leadPlaying = playing;
    if (!playing) {
      // Others stop with the lead, and stay loaded so they can all come back
      this.held = true;
      this.players.forEach((player, id) => id !== this.lead && player.pause());
      this.onHold(true);
    } else if (this.held) {
      this.resume();
      this.onHold(false);
    }
  }

  private ensure(id: SoundId, level: number) {
    let player = this.players.get(id);
    if (!player) {
      player = createAudioPlayer(FILES[id], { updateInterval: 1000 });
      player.loop = true;
      player.volume = level;
      this.players.set(id, player);
      player.addListener('playbackStatusUpdate', (status) => {
        if (id !== this.lead) return;
        this.follow(status.playing, status.isBuffering);
        this.onTick();
      });
      if (!this.held) player.play();
    }
    player.volume = level;
  }
}

export const engine = new Engine();
