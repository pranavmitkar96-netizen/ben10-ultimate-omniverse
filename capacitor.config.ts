import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.omniverse.ben10',
  appName: 'Ben 10: Ultimate Omniverse',
  webDir: 'dist',
  android: {
    backgroundColor: '#04120a',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
