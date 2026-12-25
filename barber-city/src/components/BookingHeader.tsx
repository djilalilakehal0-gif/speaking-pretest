import { View } from 'react-native';

import type { Category } from '@/lib/types';
import { space } from '@/theme';

import { PoleProgress } from './Pole';
import { BackButton } from './Screen';
import { T } from './Text';

/** Shared top of the booking steps. The pole fills as the booking comes together. */
export function BookingHeader({ step, title, sub, category }: { step: 1 | 2 | 3; title: string; sub?: string; category?: Category }) {
  return (
    <View style={{ marginBottom: space.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
        <BackButton />
        <View style={{ flex: 1 }}><PoleProgress value={step / 3} scheme={category === 'children' ? 'kids' : 'gold'} label={`Étape ${step} sur 3`} /></View>
      </View>
      <T v="title" style={{ marginTop: space.md }}>{title}</T>
      {sub && <T c="muted">{sub}</T>}
    </View>
  );
}
