import fs from 'fs';
import path from 'path';

const androidDir = path.resolve(process.cwd(), 'android');
const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
const appGradlePath = path.join(androidDir, 'app/build.gradle');

if (!fs.existsSync(androidDir)) {
  console.error('Error: android/ folder not found. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Patch AndroidManifest.xml for landscape 3D WebGL performance + largeHeap + hardware acceleration
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  if (!manifest.includes('android:hardwareAccelerated=')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:hardwareAccelerated="true"\n        android:largeHeap="true"',
    );
  }

  if (!manifest.includes('android:screenOrientation=')) {
    manifest = manifest.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:screenOrientation="sensorLandscape"',
    );
  }

  if (!manifest.includes('android:glEsVersion')) {
    manifest = manifest.replace(
      '</manifest>',
      '    <uses-feature android:glEsVersion="0x00030000" android:required="false" />\n</manifest>',
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Configured AndroidManifest.xml (landscape, hardwareAccelerated, largeHeap, GLES3).');
}

// 2. Patch MainActivity.java for immersive fullscreen & keep-screen-on during 3D gameplay
function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

const mainActivityPath = findMainActivity(path.join(androidDir, 'app/src/main/java'));
if (mainActivityPath) {
  const pkgLine =
    fs
      .readFileSync(mainActivityPath, 'utf8')
      .split('\n')
      .find((line) => line.trim().startsWith('package ')) || 'package com.sherubhai.openworld;';

  const immersiveActivity = `${pkgLine}

import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        enableImmersiveMode();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveMode();
        }
    }

    private void enableImmersiveMode() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
        }
    }
}
`;
  fs.writeFileSync(mainActivityPath, immersiveActivity, 'utf8');
  console.log(`Configured ${path.relative(process.cwd(), mainActivityPath)} (immersive fullscreen + screen awake).`);
}

// 3. Patch android/app/build.gradle for versioning & optional CI release keystore signing
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, 'utf8');

  const versionCode = Number(process.env.APK_VERSION_CODE || 1);
  const versionName = String(process.env.APK_VERSION_NAME || '1.0.0').replace(/^v/, '');

  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);

  // Keep Capacitor WebView bridge methods intact during release builds
  gradle = gradle.replace(/minifyEnabled\s+true/, 'minifyEnabled false');

  if (!gradle.includes('signingConfigs {')) {
    gradle = gradle.replace(
      /(buildTypes\s*\{\s*release\s*\{)/,
      `$1\n            if (System.getenv("KEYSTORE_PATH")) {\n                signingConfig signingConfigs.release\n            }`,
    );
    const signingBlock = `
    signingConfigs {
        release {
            def ksPath = System.getenv("KEYSTORE_PATH")
            if (ksPath != null && !ksPath.isEmpty()) {
                storeFile file(ksPath)
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS")
                keyPassword System.getenv("KEY_PASSWORD")
            }
        }
    }
    buildTypes {`;
    gradle = gradle.replace(/\s*buildTypes\s*\{/, signingBlock);
  }

  fs.writeFileSync(appGradlePath, gradle, 'utf8');
  console.log(`Configured android/app/build.gradle (v${versionName}, code ${versionCode}).`);
}
