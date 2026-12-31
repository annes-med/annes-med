/** The first two takbirs of real adhans; each one is also a notification sound of the phone, under the same name. */
export const TAKBIRS = {
  saba: { name: 'العفاسي، حزين', file: require('../../assets/takbir/takbir_saba.mp3') },
  hejaz: { name: 'العفاسي، حجاز', file: require('../../assets/takbir/takbir_hejaz.mp3') },
  qatami: { name: 'ناصر القطامي', file: require('../../assets/takbir/takbir_qatami.mp3') },
  makkah: { name: 'الحرم المكي', file: require('../../assets/takbir/takbir_makkah.mp3') },
};
export type Takbir = keyof typeof TAKBIRS;
