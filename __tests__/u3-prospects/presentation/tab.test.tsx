import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { saveUserRecord } from '../../../src/data/localStore';
import { createSession } from '../../../src/domain/session';
import { RootNavigator } from '../../../src/presentation/navigation/RootNavigator';
import { FAKE_PASSWORD, FAKE_USERNAME } from '../../u1-app-skeleton/fixtures';
import { seedCredentials } from '../../u1-app-skeleton/mocks/keychain';
import {
  has,
  press,
  renderWithProviders,
} from '../../u1-app-skeleton/presentation/helpers';

const RECORD = {
  fullName: 'Fake Rep',
  email: 'fake.rep@example.invalid',
  securityTags: {},
  currentCheckedInAgent: null,
  currentCheckedInVisitId: null,
  lastCheckedOutAgent: null,
};

describe('Prospects tab', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the Prospects screen instead of the placeholder', async () => {
    await saveUserRecord(RECORD);
    seedCredentials(FAKE_USERNAME, FAKE_PASSWORD);
    const { renderer } = await renderWithProviders(<RootNavigator />, {
      session: createSession(),
    });
    await ReactTestRenderer.act(async () => {
      await jest.advanceTimersByTimeAsync(2000);
    });
    await press(renderer, 'tab-prospects');
    await ReactTestRenderer.act(async () => {
      await jest.advanceTimersByTimeAsync(50);
    });
    expect(has(renderer, 'prospects-screen')).toBe(true);
    expect(has(renderer, 'placeholder-Prospects')).toBe(false);
    await ReactTestRenderer.act(async () => {
      renderer.unmount();
    });
  });
});
