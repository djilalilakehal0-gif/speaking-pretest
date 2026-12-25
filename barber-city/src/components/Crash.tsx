import type { ErrorBoundaryProps } from 'expo-router';
import { View } from 'react-native';

import { color } from '@/theme';

import { Empty } from './bits';

/** Shown in place of a white screen if a render ever fails. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: color.ink, justifyContent: 'center', padding: 24 }}>
      <Empty title="Something broke on this screen" body="Your bookings are safe. Reload to carry on." action="Reload" onAction={() => void retry()} />
    </View>
  );
}
