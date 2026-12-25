import type { ExpoConfig } from 'expo/config';

const projectId = process.env.EAS_PROJECT_ID;

const config: ExpoConfig = {
  name: 'Barber City',
  slug: 'barber-city',
  scheme: 'barbercity',
  version: '1.0.0',
  orientation: 'default',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#080808',
  ios: {
    bundleIdentifier: 'com.barbercity.app',
    supportsTablet: true,
    infoPlist: { ITSAppUsesNonExemptEncryption: false },
  },
  android: {
    package: 'com.barbercity.app',
    versionCode: Number(process.env.ANDROID_VERSION_CODE ?? 1),
    adaptiveIcon: {
      backgroundColor: '#080808',
      foregroundImage: './assets/adaptive-foreground.png',
      monochromeImage: './assets/adaptive-monochrome.png',
    },
    // FCM credentials for push. Optional: the app builds and runs without them.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
  },
  web: { bundler: 'metro', output: 'single', favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-image',
    'expo-secure-store',
    'expo-sharing',
    'expo-status-bar',
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 180, backgroundColor: '#080808' }],
    ['expo-notifications', { icon: './assets/notification-icon.png', color: '#D2AE62', defaultChannel: 'bookings' }],
    ['expo-image-picker', {
      photosPermission: 'Barber City uses the photo you pick as a barber’s portrait.',
      cameraPermission: false,
      microphonePermission: false,
    }],
  ],
  experiments: { typedRoutes: true },
  extra: { eas: projectId ? { projectId } : {} },
};

export default config;
