module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: ['ios/build/', 'android/build/', 'ios/Pods/', 'coverage/'],
  overrides: [
    {
      // Screens reach the server only through the domain services (U6 guard-bypass check).
      files: ['src/presentation/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['**/data/gateway'],
                message:
                  'Presentation code must not use the gateway; use the domain services.',
              },
            ],
          },
        ],
      },
    },
    {
      // Prospects data never leaves the tablet (NFR6.1): no gateway, no network client.
      files: ['src/**/prospects/**/*.{ts,tsx}'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['**/data/gateway', '**/data/transport', '**/gateway'],
                message: 'Prospects code must not use the server gateway.',
              },
            ],
            paths: [
              {
                name: 'axios',
                message: 'Prospects code makes no network call.',
              },
            ],
          },
        ],
        'no-restricted-globals': [
          'error',
          { name: 'fetch', message: 'Prospects code makes no network call.' },
          {
            name: 'XMLHttpRequest',
            message: 'Prospects code makes no network call.',
          },
          {
            name: 'WebSocket',
            message: 'Prospects code makes no network call.',
          },
        ],
        'no-restricted-properties': [
          'error',
          {
            property: 'fetch',
            message: 'Prospects code makes no network call (blob-util fetch).',
          },
          {
            property: 'config',
            object: 'ReactNativeBlobUtil',
            message: 'Only the file-system read is allowed from blob-util.',
          },
        ],
      },
    },
  ],
};
