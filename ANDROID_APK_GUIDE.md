# GitHub Android APK Build System — SHERU BHAI: THE OPEN WORLD

This project is pre-configured with **Capacitor Android** and a **GitHub Actions workflow** (`.github/workflows/build-apk.yml`) that automatically builds an installable Android `.apk` in the cloud — no Android Studio required.

## Quick Start: Download Your APK from GitHub (3 Steps)

1. **Push this repository to GitHub** (`main` or `master` branch).
2. Open your repository on GitHub and click the **Actions** tab → **Build Android APK (Sheru Bhai)**.
   - The workflow runs automatically on every push, or you can click **Run workflow** manually anytime.
3. When the build finishes (~2–4 minutes), open the workflow run and download the **Artifacts** zip (`SheruBhai-OpenWorld-v...-APK`). Unzip it on your Android phone and install the `.apk`.

## Automatic GitHub Releases (Direct Phone Download Link)

Push a version tag to create a public GitHub Release with the `.apk` attached directly:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## Optional: Signed Release APK (For Google Play / Distribution)

Debug APKs install immediately on any Android phone with zero setup. To also generate a **signed Release APK**, add these 4 repository secrets under **GitHub → Settings → Secrets and variables → Actions**:

| Secret Name | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded `.jks` / `.keystore` file (`base64 -w 0 release.keystore`) |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias inside the keystore |
| `ANDROID_KEY_PASSWORD` | Key password |

Then either run the workflow manually with `build_type = release` or push a `v*` tag.

## Local Android Build Commands

If you have Node.js 24+, JDK 21, and Android SDK installed locally:

```bash
npm run apk:sync    # Builds web game + generates & configures android/ + syncs Capacitor
npm run apk:debug   # Compiles android/app/build/outputs/apk/debug/app-debug.apk
```

