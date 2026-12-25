import { Text, type TextProps } from 'react-native';

import { color, type } from '@/theme';

type Props = TextProps & { v?: keyof typeof type; c?: keyof typeof color; center?: boolean };

/** All type in the app. `v` picks the style, `c` the colour. */
export function T({ v = 'body', c = 'white', center, style, ...rest }: Props) {
  const isTitle = v === 'hero' || v === 'title' || v === 'section';
  return (
    <Text
      accessibilityRole={isTitle ? 'header' : undefined}
      maxFontSizeMultiplier={isTitle ? 1.3 : 1.6}
      {...rest}
      style={[type[v], { color: color[c] }, center && { textAlign: 'center' }, style]}
    />
  );
}
