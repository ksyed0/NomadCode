/**
 * E2E tests — NomadCode IDE (Detox)
 *
 * Run with: npx detox test --configuration ios.sim.debug
 *
 * These tests require a running simulator/emulator and a Detox-configured build.
 * See https://wix.github.io/Detox/docs/introduction/getting-started for setup.
 *
 * TODO: Implement full E2E flows once Detox is configured:
 *   1. App launch → file explorer visible
 *   2. Tap a file → editor opens with content
 *   3. Type in editor → tab shows dirty indicator (●)
 *   4. Open command palette → search "save" → tap → dirty indicator clears
 *   5. Toggle terminal → terminal panel visible, accept command input
 *   6. Rotate to landscape (tablet) → sidebar + editor side-by-side
 */

/**
 * The first launch on a fresh install shows SetupWizard (3-step onboarding
 * gated on `hasCompletedSetup`). Zustand persists that flag to AsyncStorage,
 * so dismissing the wizard once in beforeAll survives every subsequent
 * `reloadReactNative()` call in the same run.
 *
 * We match on the visible step-1 title "Choose your theme" rather than the
 * wizard's testID. A testID set on a <View> inside a React Native <Modal>
 * doesn't always reach Detox's view hierarchy on iOS while the Modal is
 * still sliding in; the title text is a plain <Text> and shows up on both
 * platforms once the Modal is open.
 */
async function dismissSetupWizardIfVisible(): Promise<void> {
  try {
    await waitFor(element(by.text('Choose your theme'))).toBeVisible().withTimeout(10000);
  } catch {
    return; // Wizard not shown — user already onboarded this install.
  }
  // Each step's primary button uses testID btn-next / btn-skip. Those work
  // once we're sure the Modal is mounted (the title check above proves it).
  await element(by.id('btn-next')).tap();   // Step 1 → 2 (theme)
  await element(by.id('btn-next')).tap();   // Step 2 → 3 (font size)
  await element(by.id('btn-skip')).tap();   // Step 3 "Skip for now" completes setup
  await waitFor(element(by.text('Choose your theme'))).not.toBeVisible().withTimeout(10000);
}

describe('NomadCode IDE — E2E smoke tests', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
    // Metro keeps a hot-reload WebSocket open for the lifetime of the app,
    // which Detox's idle sync treats as perpetually busy work and will block
    // on indefinitely. Blacklist the dev-server URLs so matchers aren't
    // stuck waiting for network silence that never comes. Must run AFTER
    // launchApp — Detox has no live connection to invoke on before then.
    await device.setURLBlacklist([
      '.*8081/symbolicate.*',
      '.*8081/.*message.*',
      '.*8081/inspector.*',
      '.*8081/launch-js-devtools.*',
      '.*127\\.0\\.0\\.1:8081/.*',
      '.*localhost:8081/.*',
    ]);
    await dismissSetupWizardIfVisible();
  });

  beforeEach(async () => {
    await device.reloadReactNative();
    await dismissSetupWizardIfVisible();
  });

  it('launches and shows the status bar', async () => {
    await expect(element(by.text('NomadCode'))).toBeVisible();
  });

  // The sidebar collapses on phone layouts (TabletResponsive breakpoint at
  // 768pt). The iOS job runs on iPad Pro 13" so the sidebar is visible there;
  // the Android job uses a Pixel 7 emulator which is phone-sized, so skip.
  (device.getPlatform() === 'android' ? it.skip : it)(
    'shows the file explorer on tablet layout',
    async () => {
      await expect(element(by.text('EXPLORER'))).toBeVisible();
    },
  );

  it('opens the command palette via the FAB button', async () => {
    await element(by.label('Open command palette')).tap();
    await expect(element(by.text('File: Save'))).toBeVisible();
  });

  it('toggles the terminal via the FAB button', async () => {
    await element(by.label('Toggle terminal')).tap();
    // The terminal body is an xterm.js canvas inside a WebView, so its
    // content ("NomadCode Terminal v0.1") is invisible to Detox's native
    // matchers. The "TERMINAL" section header is a native <Text> above the
    // WebView — asserting on it proves the panel toggled open.
    await expect(element(by.text('TERMINAL'))).toBeVisible();
    // Toggle off.
    await element(by.label('Toggle terminal')).tap();
    await expect(element(by.text('TERMINAL'))).not.toBeVisible();
  });
});
