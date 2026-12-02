import React from 'react';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';

import { colors } from '../theme';

export type FaName = React.ComponentProps<typeof FontAwesome5>['name'];

const SIZE = {
  sm: 14,
  md: 18,
  lg: 22,
  xl: 28,
  hero: 48,
} as const;

type SizeKey = keyof typeof SIZE;

export function Icon({
  name,
  size = 'md',
  color = colors.text,
  solid = true,
  style,
}: {
  name: FaName;
  size?: SizeKey | number;
  color?: string;
  solid?: boolean;
  style?: object;
}) {
  const resolved = typeof size === 'number' ? size : SIZE[size];
  return (
    <FontAwesome5 name={name} size={resolved} color={color} solid={solid} style={style} />
  );
}
