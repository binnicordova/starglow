// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintConfigPrettier = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expoConfig,
  eslintConfigPrettier,
  { ignores: ['dist/*'] },
  {
    // src/domain is pure TypeScript so the challenge rules stay unit-testable.
    files: ['src/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-native', 'react-native-*', 'expo', 'expo-*', '@expo/*'],
              message: 'domain is pure TypeScript.',
            },
          ],
        },
      ],
    },
  },
  { files: ['__tests__/**', '**/*.test.{ts,tsx}'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
]);
