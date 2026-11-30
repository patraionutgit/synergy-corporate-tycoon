// Android helper.
//   node scripts/android.mjs run       build web, sync, install debug APK on the running emulator/device, launch it
//   node scripts/android.mjs release   build a signed release .aab (keystore from env vars, see README)
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const mode = process.argv[2] ?? 'run';
const root = process.cwd();
const isWin = process.platform === 'win32';
const APP_ID = 'com.yourstudio.synergycorporatetycoon';

const env = { ...process.env };
// Use Android Studio's bundled JDK when JAVA_HOME is not set.
if (!env.JAVA_HOME) {
  const candidates = isWin
    ? ['C:\\Program Files\\Android\\Android Studio\\jbr']
    : ['/Applications/Android Studio.app/Contents/jbr/Contents/Home', '/opt/android-studio/jbr'];
  const found = candidates.find((c) => existsSync(c));
  if (found) env.JAVA_HOME = found;
}
const sdk = env.ANDROID_HOME ?? env.ANDROID_SDK_ROOT ?? (isWin ? join(env.LOCALAPPDATA ?? '', 'Android', 'Sdk') : join(env.HOME ?? '', 'Android', 'Sdk'));
const adb = join(sdk, 'platform-tools', isWin ? 'adb.exe' : 'adb');

const sh = (cmd, cwd = root) => {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: 'inherit', cwd, env });
};
const gradlew = `"${join(root, 'android', isWin ? 'gradlew.bat' : 'gradlew')}"`;

// Debug installs include the hidden debug tools; release bundles never do.
if (mode !== 'release') env.VITE_DEBUG_TOOLS = '1';
else delete env.VITE_DEBUG_TOOLS;
sh('npm run build');
sh('npx cap sync android');
sh('node scripts/patch-capacitor-gradle.mjs');

if (mode === 'release') {
  const missing = ['SYNERGY_KEYSTORE_PATH', 'SYNERGY_KEYSTORE_PASSWORD', 'SYNERGY_KEY_ALIAS', 'SYNERGY_KEY_PASSWORD'].filter((k) => !env[k]);
  if (missing.length) {
    console.error(`\nMissing env vars: ${missing.join(', ')}. See README → "Release build".`);
    process.exit(1);
  }
  sh(`${gradlew} bundleRelease --console=plain`, join(root, 'android'));
  console.log(`\nSigned bundle: ${join(root, 'android/app/build/outputs/bundle/release/app-release.aab')}`);
} else {
  sh(`${gradlew} assembleDebug --console=plain -q`, join(root, 'android'));
  sh(`"${adb}" install -r android/app/build/outputs/apk/debug/app-debug.apk`);
  sh(`"${adb}" shell am start -n ${APP_ID}/.MainActivity`);
}
