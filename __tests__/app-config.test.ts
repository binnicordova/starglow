const app = require('../app.json');

describe('app config', () => {
  it('uses the Starglow identifiers', () => {
    expect(app.expo.android.package).toBe('com.binnicordova.starglow');
    expect(app.expo.ios.bundleIdentifier).toBe('com.binnicordova.starglow');
    expect(app.expo.version).toBe('1.0.0');
    expect(app.expo.scheme).toBe('starglow');
  });
});
