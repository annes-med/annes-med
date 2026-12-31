import { createContext, useContext } from 'react';
import { View, type ViewProps, type ViewStyle } from 'react-native';

import { LOOKS, type Hue, type Palette } from '../theme';

export const PaletteContext = createContext<Palette>(LOOKS.mocha.palette);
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

/** A thick pane of clear glass: light on its upper rim, shade on the lower one, a deep shadow under it. */
export const glassStyle = (p: Palette, radius: number) =>
  paint(
    radius,
    p.dark ? 'linear-gradient(180deg, rgba(255,255,255,0.26), rgba(255,255,255,0.08) 48%, rgba(255,255,255,0.16))' : 'linear-gradient(180deg, rgba(255,255,255,0.95), rgba(255,255,255,0.55) 48%, rgba(255,255,255,0.8))',
    `inset 0px 0px 0px 1.5px rgba(255,255,255,${p.dark ? 0.24 : 0.9}), inset 0px 2px 2px rgba(255,255,255,0.7), inset 0px -5px 9px rgba(0,0,0,0.09), 0px 2px 4px rgba(0,0,0,0.1), 0px 14px 30px rgba(0,0,0,0.24)`,
  );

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
