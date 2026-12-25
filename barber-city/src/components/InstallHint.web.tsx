import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { isShopApp } from '@/lib/env';
import { INSTALL_HINT } from '@/lib/keys';
import { color, radius, space } from '@/theme';

import { Button } from './Button';
import { Sheet } from './Sheet';
import { T } from './Text';

const app = isShopApp ? 'Barber City Manager' : 'Barber City';
const steps = [
  'Touchez Partager, le carré avec une flèche vers le haut. Il est parfois dans le menu ···',
  'Choisissez « Sur l’écran d’accueil ».',
  'Touchez Ajouter, puis ouvrez l’application depuis son icône.',
];

/** iPads say they are Macs, but no Mac has a touch screen. */
const isAppleTouch = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** iPhones never offer to install a website, so the first visit explains how. */
export function InstallHint() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!isAppleTouch() || isInstalled()) return;
    let timer: ReturnType<typeof setTimeout>;
    void AsyncStorage.getItem(INSTALL_HINT).then((seen) => { if (!seen) timer = setTimeout(() => setOpen(true), 2200); }); // after the splash
    return () => clearTimeout(timer);
  }, []);
  const close = () => { setOpen(false); void AsyncStorage.setItem(INSTALL_HINT, '1'); };

  return (
    <Sheet open={open} onClose={close} title={`Installer ${app}`}>
      <T c="muted">Pour l’ouvrir en plein écran, comme les autres applications de votre iPhone.</T>
      <View style={s.steps}>
        {steps.map((step, i) => (
          <View key={step} style={s.step}>
            <View style={s.number}><T v="strong" c="gold">{i + 1}</T></View>
            <T style={{ flex: 1 }}>{step}</T>
          </View>
        ))}
      </View>
      <Button title="J’ai compris" onPress={close} />
    </Sheet>
  );
}
const s = StyleSheet.create({
  steps: { gap: space.lg, marginVertical: space.xl },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  number: { width: 36, height: 36, borderRadius: radius.full, borderWidth: 1, borderColor: color.gold, alignItems: 'center', justifyContent: 'center' },
});
