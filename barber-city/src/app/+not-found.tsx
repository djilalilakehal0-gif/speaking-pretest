import { router } from 'expo-router';

import { Empty } from '@/components/bits';
import { Screen } from '@/components/Screen';

export default function NotFound() {
  return <Screen><Empty title="There’s nothing at this address" body="The link may be old." action="Go home" onAction={() => router.replace('/')} /></Screen>;
}
