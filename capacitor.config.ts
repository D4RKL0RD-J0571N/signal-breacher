import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.d4rkl0rd.signalbreacher',
  appName: 'Signal Breacher',
  webDir: 'dist',
  backgroundColor: '#0E0F11',
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
