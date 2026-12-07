/**
 * Unit tests — withAndroidKeyboardShortcuts config plugin
 *
 * `expo prebuild` regenerates MainApplication.kt / MainActivity.kt from the Expo
 * template, so the plugin re-applies our edits. These tests cover the pure string
 * transforms against the SDK 58 template shapes.
 */

/* eslint-disable @typescript-eslint/no-require-imports */
const plugin = require('../../plugins/withAndroidKeyboardShortcuts');

const MAIN_APPLICATION = `class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    ExpoReactHostFactory.getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        }
    )
  }
}
`;

const MAIN_ACTIVITY = `package com.nomadcode.mobileide

import android.os.Build
import android.os.Bundle

import com.facebook.react.ReactActivity

class MainActivity : ReactActivity() {
  override fun getMainComponentName(): String = "main"
}
`;

describe('addPackageRegistration', () => {
  it('adds the package after the manual-package comment, matching indentation', () => {
    const out = plugin.addPackageRegistration(MAIN_APPLICATION);
    expect(out).toContain('          add(KeyboardShortcutsPackage())');
    expect(out.indexOf('add(MyReactNativePackage())')).toBeLessThan(
      out.indexOf('add(KeyboardShortcutsPackage())'),
    );
  });

  it('is idempotent', () => {
    const once = plugin.addPackageRegistration(MAIN_APPLICATION);
    expect(plugin.addPackageRegistration(once)).toBe(once);
  });

  it('throws when the template anchor is missing', () => {
    expect(() => plugin.addPackageRegistration('class MainApplication {}')).toThrow(
      /package-list anchor/,
    );
  });
});

describe('addKeyEventHook', () => {
  it('adds the KeyEvent import and dispatchKeyEvent override inside the class', () => {
    const out = plugin.addKeyEventHook(MAIN_ACTIVITY);
    expect(out).toContain('import android.view.KeyEvent');
    expect(out).toContain('override fun dispatchKeyEvent(event: KeyEvent): Boolean');
    expect(out).toContain('reactHost');
    expect(out).toContain('getNativeModule(KeyboardShortcutsModule::class.java)');
    expect(out.trimEnd().endsWith('}')).toBe(true);
    expect(out.indexOf('dispatchKeyEvent')).toBeGreaterThan(out.indexOf('class MainActivity'));
  });

  it('is idempotent', () => {
    const once = plugin.addKeyEventHook(MAIN_ACTIVITY);
    expect(plugin.addKeyEventHook(once)).toBe(once);
  });

  it('does not duplicate an existing KeyEvent import', () => {
    const withImport = MAIN_ACTIVITY.replace(
      'import android.os.Bundle',
      'import android.os.Bundle\nimport android.view.KeyEvent',
    );
    const out = plugin.addKeyEventHook(withImport);
    expect(out.match(/import android\.view\.KeyEvent/g)).toHaveLength(1);
  });

  it('throws when the Bundle import anchor is missing', () => {
    expect(() => plugin.addKeyEventHook('class MainActivity {\n}\n')).toThrow(/Bundle/);
  });
});
