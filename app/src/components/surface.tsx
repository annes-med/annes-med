import { createContext, useContext } from 'react';
import { View, type ViewProps, type ViewStyle } from 'react-native';

import { day, type Palette } from '../theme';

export const PaletteContext = createContext<Palette>(day);
export const usePalette = () => useContext(PaletteContext);

export type Kind = 'raised' | 'raisedSmall' | 'well';

export function surfaceStyle(p: Palette, kind: Kind, radius: number): ViewStyle {
  const fill = kind === 'well' ? p.wellFill : p.raisedFill;
  return { borderRadius: radius, boxShadow: p[kind], experimental_backgroundImage: fill, ...({ backgroundImage: fill } as object) };
}

/** A piece of the soft material: standing out of the ground, or pressed into it. */
export function Surface({ kind, radius = 20, style, ...rest }: ViewProps & { kind: Kind; radius?: number }) {
  return <View {...rest} style={[surfaceStyle(usePalette(), kind, radius), style]} />;
}
