import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import * as config from '../../../src/config/config';
import type { BuildKind } from '../../../src/config/config';
import { fail, ok } from '../../../src/core/result';
import type { Result } from '../../../src/core/result';
import { parseAgentRecord } from '../../../src/data/agentsSource';
import type { AgentChange } from '../../../src/domain/agents';
import { MSG_DEV_BUILD } from '../../../src/domain/editGuard';
import { ServicesProvider } from '../../../src/presentation/providers/ServicesProvider';
import { NotesScreen } from '../../../src/presentation/screens/summary/NotesScreen';
import {
  find,
  flush,
  has,
  press,
  renderWithProviders,
  screenText,
  type,
} from '../../u1-app-skeleton/presentation/helpers';
import { storedValue } from '../../u1-app-skeleton/mocks/asyncStorage';
import {
  scriptedGateway,
  signedInSession,
} from '../../u2-home-and-agents/helpers';
import { servicesFor } from '../../u2-home-and-agents/presentation/harness';
import { EDIT_SUCCESS, R7_FULL, R8_PRODUCTION, r7WithNotes } from '../fixtures';

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
afterEach(async () => {
  jest.restoreAllMocks();
  await ReactTestRenderer.act(async () => {
    mounted.splice(0).forEach(tree => tree.unmount());
    await Promise.resolve();
  });
});

type Update = (agent: string, change: AgentChange) => Promise<Result<void>>;
type UpdateMock = jest.Mock<ReturnType<Update>, Parameters<Update>>;

async function renderNotes(options: {
  kind?: BuildKind;
  update?: UpdateMock;
  agent?: Record<string, unknown>;
}) {
  jest.spyOn(config, 'buildKind').mockReturnValue(options.kind ?? 'test');
  const session = await signedInSession();
  const { gateway, requests } = scriptedGateway({
    agentAccess: options.agent ?? R7_FULL,
    mobile_mktg_store: R8_PRODUCTION,
    agentUpdate: EDIT_SUCCESS,
  });
  const real = servicesFor(session, gateway);
  const update =
    options.update ?? jest.fn<ReturnType<Update>, Parameters<Update>>();
  const services = { ...real, agents: { ...real.agents, update } };
  const back = jest.fn();
  const rendered = await renderWithProviders(
    <ServicesProvider services={services}>
      <NotesScreen
        agentNumber="900101"
        onBack={back}
        onOpenSwitchDistrict={() => undefined}
        onOpenLogout={() => undefined}
      />
    </ServicesProvider>,
    { session },
  );
  mounted.push(rendered.renderer);
  await flush();
  return { ...rendered, requests, update, back, services };
}

const okUpdate = (): UpdateMock =>
  jest.fn<ReturnType<Update>, Parameters<Update>>(async () => ok(undefined));

describe('NotesScreen', () => {
  it('lists the notes newest first with the count in the title and a back pill', async () => {
    const { renderer, back } = await renderNotes({});
    const text = screenText(renderer);
    expect(text).toContain('Previous Notes (2)');
    // The second fixture note is dated 12/02, so it comes first.
    expect(text.indexOf('TEST second note')).toBeLessThan(
      text.indexOf('TEST first call'),
    );
    expect(text).toContain('12/01/2026 | 3:30 PM');
    expect(text).toContain('Marketing Call');
    await press(renderer, 'header-back');
    expect(back).toHaveBeenCalled();
  });

  it('shows "Please enter a note" for empty text and sends nothing', async () => {
    const update = okUpdate();
    const { renderer } = await renderNotes({ kind: 'release', update });
    await type(renderer, 'note-text', '   ');
    await press(renderer, 'note-save');
    expect(screenText(renderer)).toContain('Please enter a note');
    expect(update).not.toHaveBeenCalled();
  });

  it('keeps the text, shows the notice and makes no call in a test build', async () => {
    const { renderer, update, requests } = await renderNotes({});
    await type(renderer, 'note-text', 'TEST visit notes');
    await press(renderer, 'note-save');
    await flush();
    expect(update).not.toHaveBeenCalled();
    expect(requests.filter(r => r.key === 'agentUpdate')).toHaveLength(0);
    expect(screenText(renderer)).toContain(MSG_DEV_BUILD);
    expect(find(renderer, 'note-text')?.props.value).toBe('TEST visit notes');
  });

  it('sends the subject and the text in a release build, clears the text and keeps an elevated note', async () => {
    const update = okUpdate();
    const { renderer } = await renderNotes({ kind: 'release', update });
    await type(renderer, 'note-text', ' TEST visit notes ');
    await press(renderer, 'note-reason');
    await press(renderer, 'note-reason-E');
    await press(renderer, 'note-interaction');
    await press(renderer, 'note-interaction-email');
    await press(renderer, 'note-elevate');
    await press(renderer, 'note-save');
    await flush();
    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith('900101', {
      note: {
        author: 'Test.Rep',
        subject: 'EMAIL CONTACT - E',
        lines: 'TEST visit notes',
      },
    });
    expect(find(renderer, 'note-text')?.props.value).toBe('');
    expect(storedValue('elevatedNotes')).toBe(
      JSON.stringify(['900101|TEST visit notes']),
    );
  });

  it('uses the default reason and interaction type', async () => {
    const update = okUpdate();
    const { renderer } = await renderNotes({ kind: 'release', update });
    await type(renderer, 'note-text', 'TEST default');
    await press(renderer, 'note-save');
    await flush();
    expect(update).toHaveBeenCalledWith('900101', {
      note: {
        author: 'Test.Rep',
        subject: 'TELEPHONE CONTACT - I',
        lines: 'TEST default',
      },
    });
  });

  it('flags a note kept as elevated on this tablet', async () => {
    const { renderer } = await renderNotes({
      kind: 'release',
      update: okUpdate(),
    });
    expect(has(renderer, 'note-elevated-0')).toBe(false);
    await type(renderer, 'note-text', 'TEST second note');
    await press(renderer, 'note-elevate');
    await press(renderer, 'note-save');
    await flush();
    expect(has(renderer, 'note-elevated-0')).toBe(true);
  });

  it('keeps the text and offers Retry after a failure, and sends nothing for a note that already arrived', async () => {
    const update = jest
      .fn<ReturnType<Update>, Parameters<Update>>()
      .mockResolvedValueOnce(fail({ kind: 'network' }))
      .mockResolvedValue(ok(undefined));
    // The retry reads the record again; its newest note is the one just typed.
    const arrived = {
      ...R7_FULL,
      AGENT_NOTES: [
        {
          NOTES_SUBJECT: 'TELEPHONE CONTACT - I',
          NOTES_LINES: 'TEST arrived',
          NOTES_DATE: '202612300900',
          NOTES_CREATE_USER: 'Test.Rep',
        },
      ],
    };
    const { renderer, services } = await renderNotes({
      kind: 'release',
      update,
    });
    await type(renderer, 'note-text', 'TEST arrived');
    await press(renderer, 'note-save');
    await flush();
    expect(update).toHaveBeenCalledTimes(1);
    expect(has(renderer, 'note-failure')).toBe(true);
    expect(find(renderer, 'note-text')?.props.value).toBe('TEST arrived');
    jest
      .spyOn(services.agents, 'record')
      .mockResolvedValue(ok(parseAgentRecord(arrived)));
    await press(renderer, 'note-save');
    await flush();
    expect(update).toHaveBeenCalledTimes(1);
    expect(find(renderer, 'note-text')?.props.value).toBe('');
  });

  it('draws 50 notes at first and 50 more on Show more for an agent with 344 notes', async () => {
    const { renderer } = await renderNotes({ agent: r7WithNotes(344) });
    expect(screenText(renderer)).toContain('Previous Notes (344)');
    const rows = () =>
      renderer.root.findAll(
        n =>
          typeof n.type === 'string' &&
          /^note-row-\d+$/.test(String(n.props.testID)),
      ).length;
    expect(rows()).toBe(50);
    await press(renderer, 'notes-show-more');
    expect(rows()).toBe(100);
  });
});
