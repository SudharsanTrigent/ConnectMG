import React, { useState } from 'react';
import type { CallPlanServices } from '../../../src/domain/callPlanServices';
import { OptimizeRoutesScreen } from '../../../src/presentation/screens/callPlan/OptimizeRoutesScreen';
import { has } from '../../u1-app-skeleton/presentation/helpers';
import { AGENT_A, AGENT_B, WEEK } from '../fixtures';
import { renderU5, settleAll, unmountAll } from './harness';

afterEach(async () => {
  jest.restoreAllMocks();
  await unmountAll();
});

async function seed(services: CallPlanServices) {
  await services.scheduler.open(WEEK, 'create');
  services.scheduler.add('MON', AGENT_A);
  services.scheduler.add('MON', AGENT_B);
}

/**
 * Like the native stack: every report changes navigator state and renders the
 * screen again with a new callback. Opening the screen must not loop.
 */
function NavigatorLike({ onReport }: { onReport: (s: boolean) => void }) {
  const [, setVersion] = useState(0);
  return (
    <OptimizeRoutesScreen
      weekStart={WEEK}
      mode="create"
      onBack={() => undefined}
      onDone={() => undefined}
      onSendingChange={sending => {
        onReport(sending);
        setVersion(v => v + 1);
      }}
    />
  );
}

describe('Optimize Routes sending report (regression: screen froze on open)', () => {
  it('reports the sending state once on open, even when each report re-renders the screen', async () => {
    const onReport = jest.fn();
    const { renderer } = await renderU5(<NavigatorLike onReport={onReport} />, {
      before: seed,
    });
    await settleAll();
    expect(has(renderer, 'optimize-routes-screen')).toBe(true);
    expect(onReport).toHaveBeenCalledTimes(1);
    expect(onReport).toHaveBeenCalledWith(false);
  });
});
