import { createContext, useContext } from 'react';
import { View, type ViewProps, type ViewStyle } from 'react-native';

import { LOOKS, type Hue, type Palette } from '../theme';

export const PaletteContext = createContext<Palette>(LOOKS.glass.palette);
export const usePalette = () => useContext(PaletteContext);

export type Kind = 'raised' | 'raisedSmall' | 'well' | 'bar';

const paint = (radius: number, fill: string, boxShadow: string): ViewStyle => ({
  borderRadius: radius,
  boxShadow,
  experimental_backgroundImage: fill,
  ...({ backgroundImage: fill } as object),
});

export const surfaceStyle = (p: Palette, kind: Kind, radius: number) => paint(radius, p[`${kind}Fill`], p[kind]);

/** A coloured surface. Its text is drawn with `onHue`. */
export const hueStyle = (p: Palette, hue: Hue, radius: number) => paint(radius, p.hues[hue].fill, p.hues[hue].shadow);

/** The palette for what stands on a colour. */
const over = (p: Palette, ink: string): Palette =>
  p.flat ? { ...p, ink, soft: `${ink}CC`, faint: `${ink}88`, accent: ink, raisedSmallFill: `linear-gradient(${ink}22, ${ink}22)`, raisedSmall: 'none', wellFill: `linear-gradient(${ink}14, ${ink}14)` } : { ...p, ink };
export const onHue = (p: Palette, hue: Hue) => over(p, p.hues[hue].ink);
export const onBar = (p: Palette) => over(p, p.barInk);

/** A surface: standing over the ground, cut into it, or coloured. */
export function Surface({ kind, hue, radius = 20, style, ...rest }: ViewProps & { kind: Kind; hue?: Hue; radius?: number }) {
  const p = usePalette();
  return <View {...rest} style={[hue ? hueStyle(p, hue, radius) : surfaceStyle(p, kind, radius), style]} />;
}
