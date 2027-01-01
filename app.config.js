// Firebase (Analytics + Remote Config) is added only when a google-services.json is supplied,
// e.g. as an EAS file environment variable: GOOGLE_SERVICES_JSON=<path>. The file is never
// committed. Without it the app builds and runs normally and `track()` does nothing.
module.exports = ({ config }) => {
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;
  if (!googleServicesFile) return config;
  return {
    ...config,
    android: { ...config.android, googleServicesFile },
    plugins: [...(config.plugins ?? []), '@react-native-firebase/app'],
  };
};
