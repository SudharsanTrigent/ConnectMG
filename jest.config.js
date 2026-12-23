module.exports = {
  preset: '@react-native/jest-preset',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  setupFilesAfterEnv: [
    '<rootDir>/__tests__/u1-app-skeleton/setup.ts',
    '<rootDir>/__tests__/u2-home-and-agents/setup.ts',
    '<rootDir>/__tests__/u4-callplan-search-and-schedule/setup.ts',
    '<rootDir>/__tests__/u3-prospects/setup.ts',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native([-a-z]*)?|@react-native(-community)?|@react-native-documents|@react-navigation|@react-native-async-storage)/)',
  ],
  // Metro picks @1x/@2x/@3x itself; Jest needs one concrete file.
  moduleNameMapper: {
    // The package's default entry is an .mjs build Jest does not transform.
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
    // Metro resolves exceljs through its "browser" field to this bundle; Jest uses the same file.
    '^exceljs$': '<rootDir>/node_modules/exceljs/dist/exceljs.min.js',
    // The map page text lives in map.html.ts; Jest would find map.html itself first.
    '^(.*)/assets/map/map\\.html$': '$1/assets/map/map.html.ts',
    '^(.*)/assets/images/([a-z0-9-]+)\\.png$': '$1/assets/images/$2@1x.png',
  },
  // Screen tests load many modules; with coverage and several workers the first test of a file can pass 5 s.
  testTimeout: 20000,
  collectCoverageFrom: ['src/**/*.{ts,tsx}', 'App.tsx'],
  coverageThreshold: {
    global: {
      lines: 80,
    },
  },
};
