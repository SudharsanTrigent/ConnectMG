module.exports = {
  preset: '@react-native/jest-preset',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  setupFilesAfterEnv: ['<rootDir>/__tests__/u1-app-skeleton/setup.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native([-a-z]*)?|@react-native(-community)?|@react-navigation|@react-native-async-storage)/)',
  ],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', 'App.tsx'],
  coverageThreshold: {
    global: {
      lines: 80,
    },
  },
};
