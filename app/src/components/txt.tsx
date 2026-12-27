import { Text, type TextProps } from 'react-native';

import { font } from '../theme';
import { usePalette } from './surface';

type Props = TextProps & { size?: number; weight?: keyof typeof font; tint?: string };

export function Txt({ size = 16, weight = 'regular', tint, style, ...rest }: Props) {
  const p = usePalette();
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[{ fontFamily: font[weight], fontSize: size, lineHeight: Math.round(size * 1.5), color: tint ?? p.ink }, style]}
    />
  );
}
