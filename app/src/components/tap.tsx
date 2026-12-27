import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { isWeb } from '../theme';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
};

/** Pressable with the app's press feedback and an optional light vibration. */
export function Tap({ children, style, haptic, onPress, ...rest }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onPress={(e) => {
        if (haptic && !isWeb) Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      style={({ pressed }) => [style, pressed && { opacity: 0.7, transform: [{ scale: 0.97 }] }]}>
      {children}
    </Pressable>
  );
}
