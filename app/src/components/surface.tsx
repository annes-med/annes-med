import { createContext, useContext } from 'react';
import { View, type ViewProps, type ViewStyle } from 'react-native';

import { glass, hues, type Hue, type Palette } from '../theme';

export const PaletteContext = createContext<Palette>(glass);
export const usePalette = () => useContext(PaletteContext);

export type Kind = 'raised' | 'raisedSmall' | 'well' | 'bar';

const paint = (radius: number, fill: string, boxShadow: string): ViewStyle => ({
  borderRadius: radius,
  boxShadow,
  experimental_backgroundImage: fill,
  ...({ backgroundImage: fill } as object),
});

export const surfaceStyle = (p: Palette, kind: Kind, radius: number) => paint(radius, p[`${kind}Fill`], p[kind]);

/** Coloured glass that glows. */
export function hueStyle(hue: Hue, radius: number): ViewStyle {
  const [deep, bright, glow] = hues[hue];
  return paint(
    radius,
    `linear-gradient(90deg, ${deep}, ${bright})`,
    `inset 0px 0px 0px 1.5px rgba(255,255,255,0.24), inset 0px 1.5px 1px rgba(255,255,255,0.34), 0px 7px 18px rgba(${glow},0.38)`,
  );
}

/** A piece of glass: standing over the ground, cut into it, or coloured. */
export function Surface({ kind, hue, radius = 20, style, ...rest }: ViewProps & { kind: Kind; hue?: Hue; radius?: number }) {
  const p = usePalette();
  return <View {...rest} style={[hue ? hueStyle(hue, radius) : surfaceStyle(p, kind, radius), style]} />;
}
