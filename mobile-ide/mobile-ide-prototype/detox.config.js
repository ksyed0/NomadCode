/** @type {Detox.DetoxConfig} */
module.exports = {
  testRunner: {
    args: {
      $0: 'jest',
      config: 'detox.jest.config.js',
    },
    jest: {
      // beforeAll + dismissSetupWizardIfVisible on a cold iOS Simulator can
      // take 2-3 min (sim boot + app install + Metro bundle). 120s is Jest's
      // default hook timeout and we were tripping it. 5 min is loose enough
      // for the iPad job on macos-26 runners.
      setupTimeout: 300000,
    },
  },

  // On failure, save a screenshot of the device + a logcat/syslog slice and
  // the view hierarchy. These get uploaded by the CI "detox-artifacts-*"
  // step so we can diagnose render failures that pass Detox's idle check
  // but leave no views matching.
  artifacts: {
    rootDir: './artifacts',
    plugins: {
      log: 'failing',
      screenshot: 'failing',
      video: 'none',
      instruments: 'none',
      uiHierarchy: 'enabled',
    },
  },

  apps: {
    'ios.debug': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Debug-iphonesimulator/NomadCode.app',
      build: [
        'xcodebuild',
        '-workspace ios/NomadCode.xcworkspace',
        '-scheme NomadCode',
        '-configuration Debug',
        '-sdk iphonesimulator',
        '-derivedDataPath ios/build',
        'ENTRY_FILE=index.js',
      ].join(' '),
    },
    'ios.release': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Release-iphonesimulator/NomadCode.app',
      build: [
        'xcodebuild',
        '-workspace ios/NomadCode.xcworkspace',
        '-scheme NomadCode',
        '-configuration Release',
        '-sdk iphonesimulator',
        '-derivedDataPath ios/build',
        'ENTRY_FILE=index.js',
      ].join(' '),
    },
    'android.debug': {
      type: 'android.apk',
      binaryPath: 'android/app/build/outputs/apk/debug/app-debug.apk',
      build: 'cd android && ./gradlew assembleDebug assembleAndroidTest -DtestBuildType=debug',
      reversePorts: [8081],
    },
    'android.release': {
      type: 'android.apk',
      binaryPath: 'android/app/build/outputs/apk/release/app-release.apk',
      build: 'cd android && ./gradlew assembleRelease assembleAndroidTest -DtestBuildType=release',
    },
  },

  devices: {
    'ipad.sim': {
      type: 'ios.simulator',
      device: {
        // M5 is the current iPad Pro on Xcode 26.4 / macos-26; the older M4
        // name is no longer shipped with the runner image.
        type: 'iPad Pro 13-inch (M5)',
      },
    },
    'iphone.sim': {
      type: 'ios.simulator',
      device: {
        type: 'iPhone 15',
      },
    },
    'android.emu': {
      type: 'android.emulator',
      device: { avdName: 'test' },
    },
  },

  configurations: {
    // ── Primary E2E targets ───────────────────────────────────────────────
    'ios.ipad.debug': {
      device: 'ipad.sim',
      app: 'ios.debug',
    },
    'ios.ipad.release': {
      device: 'ipad.sim',
      app: 'ios.release',
    },
    'ios.iphone.debug': {
      device: 'iphone.sim',
      app: 'ios.debug',
    },
    'android.emu.debug': {
      device: 'android.emu',
      app: 'android.debug',
    },
    'android.emu.release': {
      device: 'android.emu',
      app: 'android.release',
    },
  },
};
