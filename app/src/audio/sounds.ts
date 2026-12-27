export type SoundId = 'rain' | 'wind' | 'sea' | 'thunder' | 'river' | 'fire' | 'crickets' | 'fan' | 'brown';

export type Mix = Partial<Record<SoundId, number>>;

export const SOUNDS: { id: SoundId; name: string }[] = [
  { id: 'rain', name: 'مطر' },
  { id: 'wind', name: 'ريح' },
  { id: 'sea', name: 'بحر' },
  { id: 'thunder', name: 'رعد بعيد' },
  { id: 'river', name: 'واد' },
  { id: 'fire', name: 'نار' },
  { id: 'crickets', name: 'صراصير الليل' },
  { id: 'fan', name: 'مروحة' },
  { id: 'brown', name: 'هدير عميق' },
];

export const PRESETS: { name: string; mix: Mix }[] = [
  { name: 'ليلة شتا', mix: { rain: 0.7, thunder: 0.5, fire: 0.45 } },
  { name: 'على البحر', mix: { sea: 0.8, wind: 0.3 } },
  { name: 'ليل الريف', mix: { crickets: 0.45, river: 0.5 } },
  { name: 'نوم عميق', mix: { brown: 0.7, fan: 0.4 } },
];
