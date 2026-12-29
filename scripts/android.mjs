// Android helper.
//   node scripts/android.mjs run       build web, sync, install debug APK on the running emulator/device, launch it
//   node scripts/android.mjs release   build a signed release .aab into store/ (keystore.properties or env vars, see README)
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const mode = process.argv[2] ?? 'run';
const root = process.cwd();
const isWin = process.platform === 'win32';
const APP_ID = 'app.synergycorporatetycoon.game';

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

if (mode === 'release' && !existsSync(join(root, 'keystore.properties'))) {
  const missing = ['SYNERGY_KEYSTORE_PATH', 'SYNERGY_KEYSTORE_PASSWORD', 'SYNERGY_KEY_ALIAS', 'SYNERGY_KEY_PASSWORD'].filter((k) => !env[k]);
  if (missing.length) {
    console.error(`\nNo keystore.properties and missing env vars: ${missing.join(', ')}. See README → "Release build".`);
    process.exit(1);
  }
}

// Real ads only go into a release; --test-ads builds one with Google's test ads (never upload it).
const testAds = process.argv.includes('--test-ads');
if (mode === 'release' && !testAds) {
  const ads = JSON.parse(readFileSync(join(root, 'ads.config.json'), 'utf8'));
  const empty = Object.keys(ads).filter((k) => !ads[k]);
  if (empty.length) {
    console.error(`\nads.config.json has no ${empty.join(', ')}: fill in the AdMob IDs, or add --test-ads for a build you do not upload.`);
    process.exit(1);
  }
  env.SYNERGY_ADS = 'live';
}

sh('npm run build');
sh('npx cap sync android');
sh('node scripts/patch-capacitor-gradle.mjs');

if (mode === 'release') {
  sh(`${gradlew} bundleRelease --console=plain`, join(root, 'android'));
  // Same version code as android/app/build.gradle: 1.7.2 → 10702.
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const [major, minor, patch] = version.split('.').map(Number);
  const code = env.SYNERGY_VERSION_CODE ?? major * 10000 + minor * 100 + patch;
  const out = join(root, 'store', `synergy-${version}-${code}${testAds ? '-test-ads' : ''}.aab`);
  mkdirSync(join(root, 'store'), { recursive: true });
  copyFileSync(join(root, 'android/app/build/outputs/bundle/release/app-release.aab'), out);
  console.log(`\nSigned bundle: ${out}`);
} else {
  sh(`${gradlew} assembleDebug --console=plain -q`, join(root, 'android'));
  sh(`"${adb}" install -r android/app/build/outputs/apk/debug/app-debug.apk`);
  sh(`"${adb}" shell am start -n ${APP_ID}/.MainActivity`);
}
