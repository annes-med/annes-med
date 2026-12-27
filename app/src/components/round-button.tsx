import type { ReactNode } from 'react';

import { surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';

type Props = { label: string; onPress: () => void; children: ReactNode; size?: number; disabled?: boolean };

export function RoundButton({ label, onPress, children, size = 48, disabled }: Props) {
  const p = usePalette();
  return (
    <Tap
      haptic
      disabled={disabled}
      accessibilityLabel={label}
      style={[surfaceStyle(p, 'raisedSmall', size / 2), { width: size, height: size, alignItems: 'center', justifyContent: 'center' }]}
      onPress={onPress}>
      {children}
    </Tap>
  );
}
