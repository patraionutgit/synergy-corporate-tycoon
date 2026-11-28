import type { CapacitorConfig } from '@capacitor/cli';

// Placeholder app id: change it before the first Play Store upload (it can never change afterwards).
export const APP_ID = 'com.yourstudio.synergy';

const config: CapacitorConfig = {
  appId: APP_ID,
  appName: 'SYNERGY! The Corporate Ladder',
  webDir: 'dist',
  backgroundColor: '#22385C',
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      backgroundColor: '#22385C',
      showSpinner: false,
      androidScaleType: 'CENTER_INSIDE',
    },
  },
};

export default config;
