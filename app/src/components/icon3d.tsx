import { Image } from 'react-native';

// Fluent Emoji by Microsoft, MIT licence
const PICTURES = {
  calendar: require('../../assets/icons3d/calendar.webp'),
  flame: require('../../assets/icons3d/flame.webp'),
  shield: require('../../assets/icons3d/shield.webp'),
  bell: require('../../assets/icons3d/bell.webp'),
  rain: require('../../assets/icons3d/rain.webp'),
  sea: require('../../assets/icons3d/sea.webp'),
  wind: require('../../assets/icons3d/wind.webp'),
  thunder: require('../../assets/icons3d/thunder.webp'),
  river: require('../../assets/icons3d/river.webp'),
  cricket: require('../../assets/icons3d/cricket.webp'),
  fan: require('../../assets/icons3d/fan.webp'),
  deep: require('../../assets/icons3d/deep.webp'),
  done: require('../../assets/icons3d/done.webp'),
  morning: require('../../assets/icons3d/morning.webp'),
  evening: require('../../assets/icons3d/evening.webp'),
  night: require('../../assets/icons3d/night.webp'),
  trophy: require('../../assets/icons3d/trophy.webp'),
  moon: require('../../assets/icons3d/moon.webp'),
  mosque: require('../../assets/icons3d/mosque.webp'),
  chart: require('../../assets/icons3d/chart.webp'),
  sun: require('../../assets/icons3d/sun.webp'),
  afternoon: require('../../assets/icons3d/afternoon.webp'),
  note: require('../../assets/icons3d/note.webp'),
};
export type Icon3DName = keyof typeof PICTURES;

/** Decorative: the text beside it says the same. */
export const Icon3D = ({ name, size = 34, dim }: { name: Icon3DName; size?: number; dim?: boolean }) => (
  <Image source={PICTURES[name]} aria-hidden style={{ width: size, height: size, opacity: dim ? 0.82 : 1 }} resizeMode="contain" />
);
