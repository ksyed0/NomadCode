const fs = require('fs');
const path = require('path');
const {
  withDangerousMod,
  withMainApplication,
  withMainActivity,
} = require('expo/config-plugins');

const SOURCE_DIR = path.join(__dirname, 'android-keyboard-shortcuts');
const SOURCE_FILES = ['KeyboardShortcutsModule.kt', 'KeyboardShortcutsPackage.kt'];

const DISPATCH_KEY_EVENT = `
  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (event.action == KeyEvent.ACTION_DOWN) {
      val module = reactHost
        ?.currentReactContext
        ?.getNativeModule(KeyboardShortcutsModule::class.java)
      if (module?.onKeyDown(event.keyCode, event) == true) return true
    }
    return super.dispatchKeyEvent(event)
  }
`;

function fail(what) {
  throw new Error(
    `withAndroidKeyboardShortcuts: could not find ${what} in the generated file. ` +
      'The Expo template changed; update plugins/withAndroidKeyboardShortcuts.js.',
  );
}

function copySources(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const pkg = cfg.android && cfg.android.package;
      if (!pkg) fail('android.package in app.json');
      const dest = path.join(
        cfg.modRequest.platformProjectRoot,
        'app/src/main/java',
        ...pkg.split('.'),
      );
      fs.mkdirSync(dest, { recursive: true });
      for (const file of SOURCE_FILES) {
        fs.copyFileSync(path.join(SOURCE_DIR, file), path.join(dest, file));
      }
      return cfg;
    },
  ]);
}

function addPackageRegistration(src) {
  if (src.includes('KeyboardShortcutsPackage()')) return src;
  const anchor = /^([ \t]*)\/\/ add\(MyReactNativePackage\(\)\)[ \t]*$/m;
  if (!anchor.test(src)) fail('the "add(MyReactNativePackage())" package-list anchor');
  return src.replace(anchor, (line, indent) => `${line}\n${indent}add(KeyboardShortcutsPackage())`);
}

function addKeyEventHook(src) {
  if (src.includes('dispatchKeyEvent')) return src;
  let out = src;
  if (!out.includes('import android.view.KeyEvent')) {
    if (!out.includes('import android.os.Bundle')) fail('the "import android.os.Bundle" anchor');
    out = out.replace('import android.os.Bundle', 'import android.os.Bundle\nimport android.view.KeyEvent');
  }
  const lastBrace = out.lastIndexOf('}');
  if (lastBrace === -1) fail('the closing brace of MainActivity');
  return `${out.slice(0, lastBrace).replace(/\s*$/, '\n')}${DISPATCH_KEY_EVENT}}\n`;
}

function registerPackage(config) {
  return withMainApplication(config, (cfg) => {
    cfg.modResults.contents = addPackageRegistration(cfg.modResults.contents);
    return cfg;
  });
}

function hookKeyEvents(config) {
  return withMainActivity(config, (cfg) => {
    cfg.modResults.contents = addKeyEventHook(cfg.modResults.contents);
    return cfg;
  });
}

function withAndroidKeyboardShortcuts(config) {
  return hookKeyEvents(registerPackage(copySources(config)));
}

module.exports = withAndroidKeyboardShortcuts;
module.exports.addPackageRegistration = addPackageRegistration;
module.exports.addKeyEventHook = addKeyEventHook;
