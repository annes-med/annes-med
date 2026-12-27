import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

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
  /** Playback was paused from outside the app: lock screen, headset or a phone call. */
  onExternalPause: () => void = () => {};

  private players = new Map<SoundId, AudioPlayer>();
  private lead: SoundId | null = null;
  private leadWasPlaying = false;
  private configured = false;

  /** Make the playing set match `levels` (volume 0 to 1 per sound). */
  sync(levels: Map<SoundId, number>) {
    if (levels.size && !this.configured) {
      this.configured = true;
      setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
    }
    // Choose the next lead before the old one goes, so the service never stops in between
    if (levels.size && (!this.lead || !levels.has(this.lead))) {
      const next = [...levels.keys()][0];
      this.ensure(next, levels.get(next)!);
      this.lead = next;
      this.leadWasPlaying = false;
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

  private ensure(id: SoundId, level: number) {
    let player = this.players.get(id);
    if (!player) {
      player = createAudioPlayer(FILES[id], { updateInterval: 1000 });
      player.loop = true;
      player.volume = level;
      this.players.set(id, player);
      player.addListener('playbackStatusUpdate', (status) => {
        if (id !== this.lead) return;
        if (status.playing) {
          this.leadWasPlaying = true;
          this.onTick();
        } else if (this.leadWasPlaying && !status.isBuffering) {
          this.leadWasPlaying = false;
          this.onExternalPause();
        }
      });
      player.play();
    }
    player.volume = level;
  }
}

export const engine = new Engine();
