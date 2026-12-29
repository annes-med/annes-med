import type { AppGroup, PhoneApp } from '../../modules/home-widget';

// A browser cannot see the phone's apps, so the preview shows a few examples
let list: PhoneApp[] = (
  [
    ['واتساب', 'talk'],
    ['الهاتف', 'talk'],
    ['جيميل', 'talk'],
    ['Claude', 'work'],
    ['Chrome', 'work'],
    ['Drive', 'work'],
    ['فيسبوك', 'fun', true],
    ['تيك توك', 'fun', true],
    ['الكاميرا', 'fun'],
    ['الحاسبة', 'tool'],
    ['المنبه', 'tool'],
  ] as [string, AppGroup, boolean?][]
).map(([name, group, locked = false]) => ({ id: name, name, group, locked }));

const change = (id: string, part: Partial<PhoneApp>) => void (list = list.map((a) => (a.id === id ? { ...a, ...part } : a)));

export const phoneApps = {
  apps: async () => list,
  setGroup: (id: string, group: AppGroup) => change(id, { group }),
  setLocked: (id: string, locked: boolean) => change(id, { locked }),
  open: (_id: string) => {},
};
