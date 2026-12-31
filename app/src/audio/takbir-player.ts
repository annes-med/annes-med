import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

import { TAKBIRS, type Takbir } from './takbirs';

let player: AudioPlayer | null = null;

export function stopTakbir() {
  player?.remove();
  player = null;
}

/** Lets the user hear one; a new one takes the place of the last. */
export function playTakbir(id: Takbir) {
  stopTakbir();
  player = createAudioPlayer(TAKBIRS[id].file);
  player.play();
}
