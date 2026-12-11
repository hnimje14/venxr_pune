import type { CapacitorConfig } from "@capacitor/cli";

// The Android app is a shell around the live web app (decision-log #49): it loads the Vercel
// site, so every release reaches the app without a new APK. The only reason it exists is
// background location, which a PWA can't have: auto check-out with the phone locked, and
// readings that say whether the location was faked.
const config: CapacitorConfig = {
  appId: "tech.venxr.people",
  appName: "Venxr People",
  webDir: "native/www",
  server: {
    url: "https://venxr-people-liart.vercel.app",
    androidScheme: "https",
  },
  android: {
    // Without it Android stops background location updates after about 5 minutes.
    useLegacyBridge: true,
  },
};

export default config;
