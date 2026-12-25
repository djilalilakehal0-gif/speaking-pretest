import { router } from 'expo-router';

import { Empty } from '@/components/bits';
import { Screen } from '@/components/Screen';

export default function NotFound() {
  return <Screen><Empty title="Il n’y a rien à cette adresse" body="Le lien est peut-être ancien." action="Retour à l’accueil" onAction={() => router.replace('/')} /></Screen>;
}
