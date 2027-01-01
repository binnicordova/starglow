const app = require('../app.json');

describe('app config', () => {
  it('uses the Starglow identifiers', () => {
    expect(app.expo.android.package).toBe('com.binnicordova.starglow');
    expect(app.expo.ios.bundleIdentifier).toBe('com.binnicordova.starglow');
    expect(app.expo.version).toBe('1.0.0');
    expect(app.expo.scheme).toBe('starglow');
  });
});

describe('OTA updates and privacy', () => {
  it('uses EAS Update with an app-version runtime and blocks the ad ID', () => {
    expect(app.expo.runtimeVersion).toEqual({ policy: 'appVersion' });
    expect(app.expo.updates.url).toMatch(/^https:\/\/u\.expo\.dev\//);
    expect(app.expo.android.blockedPermissions).toContain('com.google.android.gms.permission.AD_ID');
  });

  it('ships production builds on the production update channel', () => {
    const eas = require('../eas.json');
    expect(eas.build.production.channel).toBe('production');
  });
});
