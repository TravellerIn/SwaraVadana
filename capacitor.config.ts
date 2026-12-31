/**
 * Capacitor configuration for packaging SwaraVadana as an Android app later.
 *
 * Setup steps when ready:
 *   npm install @capacitor/core @capacitor/cli @capacitor/android
 *   npx cap add android
 *   npm run build
 *   npx cap sync android
 *   npx cap open android
 */
const config = {
  appId: 'com.swaravadana.app',
  appName: 'SwaraVadana',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
