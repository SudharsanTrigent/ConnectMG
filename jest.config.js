module.exports = {
  preset: '@react-native/jest-preset',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  setupFilesAfterEnv: [
    '<rootDir>/__tests__/u1-app-skeleton/setup.ts',
    '<rootDir>/__tests__/u2-home-and-agents/setup.ts',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native([-a-z]*)?|@react-native(-community)?|@react-navigation|@react-native-async-storage)/)',
  ],
  // Metro picks @1x/@2x/@3x itself; Jest needs one concrete file.
  moduleNameMapper: {
    '^(.*)/assets/images/([a-z-]+)\\.png$': '$1/assets/images/$2@1x.png',
  },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', 'App.tsx'],
  coverageThreshold: {
    global: {
      lines: 80,
    },
  },
};
