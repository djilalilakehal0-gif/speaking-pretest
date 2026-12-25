import type { ExpoConfig } from 'expo/config';

const projectId = process.env.EAS_PROJECT_ID;

// One codebase, two apps. The shop app is built with EXPO_PUBLIC_APP=shop.
const variant = process.env.EXPO_PUBLIC_APP || 'customer';
if (variant !== 'customer' && variant !== 'shop') throw new Error(`EXPO_PUBLIC_APP must be "customer" or "shop", not "${variant}".`);
const app = variant === 'shop'
  ? { name: 'Barber City Manager', scheme: 'barbercitymanager', id: 'com.barbercity.manager', icon: './assets/icon-shop.png', favicon: './assets/favicon-shop.png', iconBackground: '#5C1622' }
  : { name: 'Barber City', scheme: 'barbercity', id: 'com.barbercity.app', icon: './assets/icon.png', favicon: './assets/favicon.png', iconBackground: '#080808' };

const config: ExpoConfig = {
  name: app.name,
  slug: 'barber-city',
  scheme: app.scheme,
  version: '1.0.0',
  orientation: 'default',
  icon: app.icon,
  userInterfaceStyle: 'dark',
  backgroundColor: '#080808',
  ios: {
    bundleIdentifier: app.id,
    supportsTablet: true,
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: app.id,
    versionCode: Number(process.env.ANDROID_VERSION_CODE ?? 1),
    adaptiveIcon: {
      backgroundColor: app.iconBackground,
      foregroundImage: './assets/adaptive-foreground.png',
      monochromeImage: './assets/adaptive-monochrome.png',
    },
    // FCM credentials for push. Optional: the app builds and runs without them.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
  },
  web: { bundler: 'metro', output: 'single', favicon: app.favicon },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-image',
    'expo-secure-store',
    'expo-sharing',
    'expo-status-bar',
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 190, backgroundColor: '#080808' }],
    ['expo-notifications', { icon: './assets/notification-icon.png', color: '#D2AE62', defaultChannel: 'bookings' }],
    ['expo-image-picker', {
      photosPermission: 'Barber City utilise la photo choisie comme portrait du barbier.',
      cameraPermission: false,
      microphonePermission: false,
    }],
  ],
  // The web version sits in a folder of a larger site (scripts/build-pages.mjs).
  experiments: { typedRoutes: true, baseUrl: process.env.WEB_BASE_URL },
  extra: { eas: projectId ? { projectId } : {} },
};

export default config;
