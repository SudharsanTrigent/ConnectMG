/** Made-up values for tests only. None of these is a real login, password or key. */
export const FAKE_SETTINGS: Record<string, string> = {
  TX_BASE_URL: 'https://tx.example.invalid/webapp',
  TX_API_LOGIN: 'fake-tx-api-login',
  TX_API_SECRET: 'fake-tx-api-secret',
  FL_BASE_URL: 'https://fl.example.invalid/webapp',
  FL_API_LOGIN: 'fake-fl-api-login',
  FL_API_SECRET: 'fake-fl-api-secret',
  GOOGLE_MAPS_KEY: 'fake-maps-key',
};

export const SETTING_NAMES = Object.keys(FAKE_SETTINGS);

export const FAKE_USERNAME = 'fake.rep';
export const FAKE_PASSWORD = 'fake-pass-1234';

export const FAKE_LOGIN_BODY = {
  full_name: 'Fake Rep',
  email: 'fake.rep@example.invalid',
  current_checked_in_agent: '',
  current_checked_in_visit_id: '',
  last_checked_out_agent: '12345',
  security_tags: { reports: 'Y' },
};

/** Every made-up secret value, to check that logs and screens never show them. */
export const ALL_FAKE_SECRETS = [
  FAKE_PASSWORD,
  FAKE_SETTINGS.TX_API_LOGIN,
  FAKE_SETTINGS.TX_API_SECRET,
  FAKE_SETTINGS.FL_API_LOGIN,
  FAKE_SETTINGS.FL_API_SECRET,
  FAKE_SETTINGS.GOOGLE_MAPS_KEY,
];
