import type { CapacitorConfig } from '@capacitor/cli';

// The native app loads the live site. Content updates ship with each web
// deploy; a new store build is only needed for native changes (icons, plugins,
// permissions, version bumps).
const config: CapacitorConfig = {
  appId: 'help.allforall.app',
  appName: 'All4All',
  webDir: 'www', // offline fallback only, see www/index.html
  server: {
    url: 'https://www.allforall.help',
    cleartext: false,
    errorPath: 'index.html',
    allowNavigation: ['www.allforall.help', 'allforall.help', '*.allforall.help'],
  },
  ios: {
    contentInset: 'automatic',
    limitsNavigationsToAppBoundDomains: false,
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    // Insets are handled natively in MainActivity, the site doesn't read the CSS vars.
    SystemBars: { insetsHandling: 'disable' },
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
  },
};

export default config;
