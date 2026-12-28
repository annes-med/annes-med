import AudioLines from 'lucide-react-native/icons/audio-lines';
import Bug from 'lucide-react-native/icons/bug';
import CloudLightning from 'lucide-react-native/icons/cloud-lightning';
import CloudRain from 'lucide-react-native/icons/cloud-rain';
import Droplets from 'lucide-react-native/icons/droplets';
import Fan from 'lucide-react-native/icons/fan';
import Flame from 'lucide-react-native/icons/flame';
import Waves from 'lucide-react-native/icons/waves';
import Wind from 'lucide-react-native/icons/wind';

import type { SoundId } from '../audio/sounds';

export const soundIcon: Record<SoundId, typeof Wind> = {
  rain: CloudRain,
  wind: Wind,
  sea: Waves,
  thunder: CloudLightning,
  river: Droplets,
  fire: Flame,
  crickets: Bug,
  fan: Fan,
  brown: AudioLines,
};

export { default as Bell } from 'lucide-react-native/icons/bell';
export { default as Calendar } from 'lucide-react-native/icons/calendar-days';
export { default as Check } from 'lucide-react-native/icons/check';
export { default as Left } from 'lucide-react-native/icons/chevron-left';
export { default as Right } from 'lucide-react-native/icons/chevron-right';
export { default as Close } from 'lucide-react-native/icons/x';
export { default as Write } from 'lucide-react-native/icons/pen-line';
export { default as Mic } from 'lucide-react-native/icons/mic';
export { default as Minus } from 'lucide-react-native/icons/minus';
export { default as Moon } from 'lucide-react-native/icons/moon';
export { default as Pause } from 'lucide-react-native/icons/pause';
export { default as Play } from 'lucide-react-native/icons/play';
export { default as Plus } from 'lucide-react-native/icons/plus';
export { default as Back } from 'lucide-react-native/icons/undo-2';
export { default as Trash } from 'lucide-react-native/icons/trash-2';
export { default as Flame } from 'lucide-react-native/icons/flame';
export { default as Shield } from 'lucide-react-native/icons/shield';
export { default as Users } from 'lucide-react-native/icons/users';
