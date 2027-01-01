import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import * as config from '../../../src/config/config';
import type { BuildKind } from '../../../src/config/config';
import { fail, ok } from '../../../src/core/result';
import type { Result } from '../../../src/core/result';
import { createAgentDirectory } from '../../../src/domain/agentDirectory';
import type { AgentChange } from '../../../src/domain/agents';
import { MSG_DEV_BUILD } from '../../../src/domain/editGuard';
import { ServicesProvider } from '../../../src/presentation/providers/ServicesProvider';
import { SummaryScreen } from '../../../src/presentation/screens/summary/SummaryScreen';
import {
  find,
  flush,
  has,
  press,
  renderWithProviders,
  screenText,
  type,
} from '../../u1-app-skeleton/presentation/helpers';
import {
  scriptedGateway,
  signedInSession,
} from '../../u2-home-and-agents/helpers';
import { servicesFor } from '../../u2-home-and-agents/presentation/harness';
import { EDIT_SUCCESS, R7_FULL, R8_PRODUCTION } from '../fixtures';

const ANSWERS = {
  agentAccess: R7_FULL,
  mobile_mktg_store: R8_PRODUCTION,
  agentUpdate: EDIT_SUCCESS,
};

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
afterEach(async () => {
  jest.restoreAllMocks();
  await ReactTestRenderer.act(async () => {
    mounted.splice(0).forEach(tree => tree.unmount());
    await Promise.resolve();
  });
});

type Update = (agent: string, change: AgentChange) => Promise<Result<void>>;

/** Renders the Summary screen with a fake C5 `update` over scripted mock answers. */
async function renderSummary(options: {
  kind?: BuildKind;
  update?: jest.Mock<ReturnType<Update>, Parameters<Update>>;
  realUpdateAs?: string;
}) {
  jest.spyOn(config, 'buildKind').mockReturnValue(options.kind ?? 'test');
  const session = await signedInSession();
  const { gateway, requests } = scriptedGateway(ANSWERS);
  const real = servicesFor(session, gateway);
  const update =
    options.update ?? jest.fn<ReturnType<Update>, Parameters<Update>>();
  const services = {
    ...real,
    agents:
      options.realUpdateAs !== undefined
        ? createAgentDirectory({
            gateway,
            session,
            buildKind: () => 'release',
            testAccount: () => options.realUpdateAs ?? null,
          })
        : { ...real.agents, update },
  };
  const rendered = await renderWithProviders(
    <ServicesProvider services={services}>
      <SummaryScreen agentNumber="900101" onOpenNotes={() => undefined} />
    </ServicesProvider>,
    { session },
  );
  mounted.push(rendered.renderer);
  await flush();
  return { ...rendered, requests, update };
}

const okUpdate = () =>
  jest.fn<ReturnType<Update>, Parameters<Update>>(async () => ok(undefined));
const updates = (requests: { key: string }[]) =>
  requests.filter(request => request.key === 'agentUpdate');

describe('Summary dialogs in a test build', () => {
  it('closes every Update and Delete with the notice and sends nothing', async () => {
    const { renderer, requests, update } = await renderSummary({});
    const attempts: Array<() => Promise<void>> = [
      async () => {
        await press(renderer, 'agent-edit');
        await type(renderer, 'edit-email', 'changed@test.invalid');
        await press(renderer, 'edit-dialog-update');
      },
      async () => {
        await press(renderer, 'rater-edit');
        await press(renderer, 'rater-option-FSC');
        await press(renderer, 'rater-dialog-update');
      },
      async () => {
        await press(renderer, 'competitors-edit');
        await press(renderer, 'competitor-option-12');
        await press(renderer, 'competitors-dialog-update');
      },
      async () => {
        await press(renderer, 'contact-edit-2');
        await type(renderer, 'contact-name', 'TEST Changed');
        await press(renderer, 'contact-dialog-update');
      },
      async () => {
        await press(renderer, 'contact-edit-2');
        await press(renderer, 'contact-delete');
        await press(renderer, 'contact-delete-yes');
      },
    ];
    for (const attempt of attempts) {
      await attempt();
      await flush();
      expect(has(renderer, 'dev-notice')).toBe(true);
      expect(screenText(renderer)).toContain(MSG_DEV_BUILD);
      // The dialog is closed and the values on screen are as they were.
      expect(has(renderer, 'edit-dialog')).toBe(false);
      expect(has(renderer, 'rater-dialog')).toBe(false);
      expect(has(renderer, 'competitors-dialog')).toBe(false);
      expect(has(renderer, 'contact-dialog')).toBe(false);
      expect(find(renderer, 'rater-value')?.children).toEqual(['ITC']);
      expect(screenText(renderer)).toContain('owner@test.invalid');
      expect(screenText(renderer)).toContain('TEST BEN, CSR');
      await press(renderer, 'dev-notice-close');
    }
    expect(update).not.toHaveBeenCalled();
    expect(updates(requests)).toHaveLength(0);
  });

  it('drops the typed values on Cancel and on a tap outside', async () => {
    const { renderer } = await renderSummary({});
    await press(renderer, 'agent-edit');
    await type(renderer, 'edit-email', 'typed@test.invalid');
    await press(renderer, 'edit-dialog-cancel');
    expect(has(renderer, 'edit-dialog')).toBe(false);
    await press(renderer, 'agent-edit');
    expect(find(renderer, 'edit-email')?.props.value).toBe(
      'owner@test.invalid',
    );
    await press(renderer, 'edit-dialog-backdrop');
    expect(has(renderer, 'edit-dialog')).toBe(false);
  });
});

describe('Summary dialogs in a release build', () => {
  it('sends only the changed fields from each dialog', async () => {
    const update = okUpdate();
    const { renderer } = await renderSummary({ kind: 'release', update });

    await press(renderer, 'agent-edit');
    await type(renderer, 'edit-email', 'changed@test.invalid');
    await press(renderer, 'edit-dialog-update');
    expect(update).toHaveBeenLastCalledWith('900101', {
      email: 'changed@test.invalid',
    });
    expect(has(renderer, 'edit-dialog')).toBe(false);

    await press(renderer, 'rater-edit');
    await press(renderer, 'rater-option-FSC');
    await press(renderer, 'rater-dialog-update');
    expect(update).toHaveBeenLastCalledWith('900101', {
      comparativeRater: 'FSC',
    });

    await press(renderer, 'competitors-edit');
    await press(renderer, 'competitor-option-12');
    await press(renderer, 'competitors-dialog-update');
    expect(update).toHaveBeenLastCalledWith('900101', {
      competitors: ['11', '12', '13'],
    });

    await press(renderer, 'competitors-edit');
    await press(renderer, 'competitors-select-all');
    await press(renderer, 'competitors-select-all');
    await press(renderer, 'competitors-dialog-update');
    expect(update).toHaveBeenLastCalledWith('900101', { competitors: [] });
  });

  it('sends the phone parts, the premium digits and the changed hours groups', async () => {
    const update = okUpdate();
    const { renderer } = await renderSummary({ kind: 'release', update });
    await press(renderer, 'agent-edit');
    await type(renderer, 'edit-phone', '555-010-0999');
    await type(renderer, 'edit-avg', '3a00,000');
    await press(renderer, 'edit-hours-sat');
    await press(renderer, 'edit-hours-monfri-open');
    await press(renderer, 'edit-hours-monfri-open-10:00 AM');
    await press(renderer, 'edit-dialog-update');
    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenLastCalledWith('900101', {
      phoneArea: '555',
      phoneNumber1: '010',
      phoneNumber2: '0999',
      premiumVolume: '300000',
      hours: {
        'Mon-Fri': { open: '10:00 AM', close: '5:00 PM' },
        Sat: { open: '9:00 AM', close: '5:00 PM' },
      },
    });
  });

  it('lists every hours line from the info button', async () => {
    const { renderer } = await renderSummary({});
    expect(has(renderer, 'hours-list')).toBe(false);
    await press(renderer, 'hours-info');
    expect(has(renderer, 'hours-list')).toBe(true);
    // 12-hour with no AM or PM, as Flutter shows it.
    expect(screenText(renderer)).toContain('Mon-Fri: 9:30-5:00');
  });

  it('edits and deletes a contact by its slot, and adds into the lowest free slot', async () => {
    const update = okUpdate();
    const { renderer } = await renderSummary({ kind: 'release', update });
    // The fifth contact sits in the fourth row on screen; its slot is 5.
    await press(renderer, 'contact-edit-5');
    await type(renderer, 'contact-name', 'TEST Eve Two');
    await press(renderer, 'contact-dialog-update');
    expect(update).toHaveBeenLastCalledWith('900101', {
      contactSlot: {
        slot: 5,
        name: 'TEST Eve Two',
        title: 'Broker',
        email: 'eve@test.invalid',
      },
    });

    await press(renderer, 'contact-edit-2');
    await press(renderer, 'contact-delete');
    expect(screenText(renderer)).toContain('Delete this contact?');
    expect(update).toHaveBeenCalledTimes(1);
    await press(renderer, 'contact-delete-yes');
    expect(update).toHaveBeenLastCalledWith('900101', {
      contactSlot: { slot: 2, name: '', title: '', email: '' },
    });

    await press(renderer, 'contact-add');
    await type(renderer, 'contact-name', 'TEST New');
    await press(renderer, 'contact-dialog-update');
    expect(update).toHaveBeenLastCalledWith('900101', {
      contactSlot: { slot: 4, name: 'TEST New', title: '', email: '' },
    });
  });

  it('closes with no call when nothing changed', async () => {
    const update = okUpdate();
    const { renderer } = await renderSummary({ kind: 'release', update });
    await press(renderer, 'agent-edit');
    await press(renderer, 'edit-dialog-update');
    expect(has(renderer, 'edit-dialog')).toBe(false);
    await press(renderer, 'rater-edit');
    await press(renderer, 'rater-dialog-update');
    expect(update).not.toHaveBeenCalled();
  });

  it('never reaches the gateway for the test account, and shows the notice', async () => {
    const { renderer, requests } = await renderSummary({
      kind: 'release',
      realUpdateAs: 'TEST.REP ',
    });
    await press(renderer, 'rater-edit');
    await press(renderer, 'rater-option-FSC');
    await press(renderer, 'rater-dialog-update');
    await flush();
    expect(updates(requests)).toHaveLength(0);
    expect(screenText(renderer)).toContain(MSG_DEV_BUILD);
    expect(has(renderer, 'rater-dialog')).toBe(false);
  });

  it('keeps the dialog open with Retry and the typed values after a failure', async () => {
    const update = jest
      .fn<ReturnType<Update>, Parameters<Update>>()
      .mockResolvedValueOnce(fail({ kind: 'network' }))
      .mockResolvedValueOnce(ok(undefined));
    const { renderer } = await renderSummary({ kind: 'release', update });
    await press(renderer, 'agent-edit');
    await type(renderer, 'edit-email', 'typed@test.invalid');
    await press(renderer, 'edit-dialog-update');
    expect(has(renderer, 'edit-dialog')).toBe(true);
    expect(has(renderer, 'edit-dialog-failure')).toBe(true);
    expect(find(renderer, 'edit-email')?.props.value).toBe(
      'typed@test.invalid',
    );
    expect(screenText(renderer)).toContain('Retry');
    await press(renderer, 'edit-dialog-update');
    expect(update).toHaveBeenCalledTimes(2);
    expect(has(renderer, 'edit-dialog')).toBe(false);
  });

  it('sends one call for a double tap', async () => {
    let release: (value: Result<void>) => void = () => undefined;
    const update = jest.fn<ReturnType<Update>, Parameters<Update>>(
      () => new Promise<Result<void>>(resolve => (release = resolve)),
    );
    const { renderer } = await renderSummary({ kind: 'release', update });
    await press(renderer, 'rater-edit');
    await press(renderer, 'rater-option-CCI');
    await press(renderer, 'rater-dialog-update');
    await press(renderer, 'rater-dialog-update');
    expect(update).toHaveBeenCalledTimes(1);
    await ReactTestRenderer.act(async () => {
      release(ok(undefined));
      await Promise.resolve();
    });
    expect(has(renderer, 'rater-dialog')).toBe(false);
  });
});
