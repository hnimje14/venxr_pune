# Venxr People Android app

Why it exists: decision-log #49. It's the same website inside an Android shell, plus two
things a browser can't do: watch location with the phone locked (auto check-out when you
leave the office) and tell when a location is faked.

## Getting the app (staff)

1. On the Android phone, open **https://github.com/hnimje14/venxr_pune/releases/tag/android-latest**.
2. Download `venxr-people.apk` and open it. Allow "Install unknown apps" for the browser when asked.
3. Open Venxr People and sign in with your work email and password (Google sign-in isn't available inside the app).
4. On the first check-in, allow location **While using the app**, and allow notifications.
5. Samsung, Xiaomi, Oppo, Vivo, OnePlus: Settings → Apps → Venxr People → Battery → **Unrestricted**,
   otherwise the phone may stop the app in your pocket and auto check-out happens only when you next open it.

While you're checked in at the office a notification says so; it goes away when you check out.
If you leave the office, the phone reminds you every minute to come back; after 2 minutes you are
checked out and can't check in again today until HR allows it (decision-log #51).

## Updates

Web changes reach the app on the next open; no reinstall. A new APK is built only when the
Android shell changes (the `Android app` workflow), and installs over the old one.

## One-time setup: the release signing key (super-admin)

Every APK must be signed with the same key, or phones refuse the update. The key was made on
Nahush's laptop in `~/.venxr-android/` (never commit it: the repo is public). Keep a copy of that
folder somewhere safe; losing it means everyone reinstalls. Add it to GitHub once:

```
cd ~/venxr_pune
. ~/.venxr-android/keystore.env
base64 -w0 ~/.venxr-android/venxr-release.jks | gh secret set ANDROID_KEYSTORE_B64
printf %s "$ANDROID_KEYSTORE_PASSWORD" | gh secret set ANDROID_KEYSTORE_PASSWORD
printf %s "$ANDROID_KEY_PASSWORD" | gh secret set ANDROID_KEY_PASSWORD
printf %s "$ANDROID_KEY_ALIAS" | gh secret set ANDROID_KEY_ALIAS
gh workflow run "Android app"
```

Until then the workflow builds a debug APK, which works but can't update in place.

## Changing the shell

`capacitor.config.ts` (site URL, app id), `android/` (manifest, icons, Gradle). After changing
plugins or the config run `npm run android:sync`. Icons and splash: `npm run icons`.
Location code: `src/lib/native-location.ts`, used by `src/lib/geolocation.ts` (check-in, fake-GPS
refusal) and `src/components/geofence-watcher.tsx` (background auto check-out).
