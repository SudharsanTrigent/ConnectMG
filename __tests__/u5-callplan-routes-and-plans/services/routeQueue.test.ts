import { fail, ok } from '../../../src/core/result';
import type { Failure, Result } from '../../../src/core/result';
import type { LatLng } from '../../../src/core/geo';
import type { Day, ScheduledAgent } from '../../../src/domain/callPlan';
import { createRouteQueue } from '../../../src/domain/routeQueue';
import type { DayRoute, RoutePlanner } from '../../../src/domain/routePlanner';
import { NO_ROUTE_FIELD } from '../../../src/domain/routePlanner';
import { signedInSession } from '../../u4-callplan-search-and-schedule/helpers';
import {
  AGENT_A,
  AGENT_B,
  AGENT_C,
  AGENT_D,
  KNOWN_POINTS,
  WEEK,
} from '../fixtures';

interface Held {
  day: string;
  stops: ScheduledAgent[];
  origin: LatLng | null;
  signal: AbortSignal | undefined;
  answer: (result: Result<DayRoute>) => void;
}

/** A planner that holds every request until the test answers it. */
function heldPlanner(): { planner: RoutePlanner; calls: Held[] } {
  const calls: Held[] = [];
  const planner: RoutePlanner = {
    routeForDay: (stops, origin, signal) =>
      new Promise(resolve => {
        calls.push({
          day: stops.map(s => s.agentNumber).join(','),
          stops,
          origin,
          signal,
          answer: resolve,
        });
      }),
  };
  return { planner, calls };
}

const routeOf = (stops: ScheduledAgent[]): DayRoute => ({
  orderedStops: [...stops].reverse(),
  path: KNOWN_POINTS,
  distanceText: '1.0 km',
  durationText: '5m',
  origin: null,
});

const stopsFor = (
  ...entries: [Day, ScheduledAgent[]][]
): Record<Day, ScheduledAgent[]> => {
  const stops: Record<Day, ScheduledAgent[]> = {
    MON: [],
    TUE: [],
    WED: [],
    THU: [],
    FRI: [],
  };
  entries.forEach(([day, list]) => {
    stops[day] = list;
  });
  return stops;
};

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

async function setup() {
  const session = await signedInSession();
  const { planner, calls } = heldPlanner();
  const queue = createRouteQueue({ planner, session });
  return { session, planner, calls, queue };
}

describe('route queue', () => {
  it('asks Monday first and one day at a time, with waiting days marked asking', async () => {
    const { calls, queue } = await setup();
    queue.load(
      WEEK,
      stopsFor(['WED', [AGENT_C]], ['MON', [AGENT_A]], ['TUE', [AGENT_B]]),
      null,
    );
    expect(calls.map(c => c.day)).toEqual(['900001']);
    expect(queue.states().MON.status).toBe('asking');
    expect(queue.states().TUE.status).toBe('asking');
    expect(queue.states().THU.status).toBe('idle');
    calls[0].answer(ok(routeOf(calls[0].stops)));
    await flush();
    expect(calls.map(c => c.day)).toEqual(['900001', '900002']);
    expect(queue.states().MON.status).toBe('optimized');
    expect(queue.states().MON.route?.orderedStops).toBeDefined();
  });

  it('moves a tapped waiting day and a retried day to the front', async () => {
    const { calls, queue } = await setup();
    queue.load(
      WEEK,
      stopsFor(
        ['MON', [AGENT_A]],
        ['TUE', [AGENT_B]],
        ['WED', [AGENT_C]],
        ['THU', [AGENT_D]],
      ),
      null,
    );
    queue.prioritise('THU');
    calls[0].answer(fail({ kind: 'network' }));
    await flush();
    expect(calls.map(c => c.day)).toEqual(['900001', '900004']);
    expect(queue.states().MON.status).toBe('failed');
    queue.retry('MON');
    calls[1].answer(ok(routeOf(calls[1].stops)));
    await flush();
    // Monday is asked again before Tuesday and Wednesday.
    expect(calls.map(c => c.day)).toEqual(['900001', '900004', '900001']);
    expect(queue.states().MON.status).toBe('asking');
  });

  it('does not retry a day that is not failed', async () => {
    const { calls, queue } = await setup();
    queue.load(WEEK, stopsFor(['MON', [AGENT_A]]), null);
    queue.retry('MON');
    queue.retry('FRI');
    expect(calls).toHaveLength(1);
  });

  it('keeps a result for the same stops and asks again when the stops change', async () => {
    const { calls, queue } = await setup();
    queue.load(WEEK, stopsFor(['MON', [AGENT_A, AGENT_B]]), null);
    calls[0].answer(ok(routeOf(calls[0].stops)));
    await flush();
    queue.load(WEEK, stopsFor(['MON', [AGENT_A, AGENT_B]]), null);
    expect(calls).toHaveLength(1);
    expect(queue.states().MON.status).toBe('optimized');
    // The rep reordered the day: the old result no longer applies.
    queue.load(WEEK, stopsFor(['MON', [AGENT_B, AGENT_A]]), null);
    expect(queue.states().MON.status).toBe('asking');
    expect(calls).toHaveLength(2);
  });

  it('records noRoute and failed days with their messages', async () => {
    const { calls, queue } = await setup();
    queue.load(WEEK, stopsFor(['MON', [AGENT_A]], ['TUE', [AGENT_B]]), null);
    const none: Failure = {
      kind: 'invalid',
      field: NO_ROUTE_FIELD,
      message: 'No route found for this day',
    };
    calls[0].answer(fail(none));
    await flush();
    calls[1].answer(fail({ kind: 'config', missing: ['GOOGLE_MAPS_KEY'] }));
    await flush();
    const states = queue.states();
    expect(states.MON).toMatchObject({
      status: 'noRoute',
      message: 'No route found for this day',
    });
    expect(states.TUE.status).toBe('failed');
    expect(states.TUE.message).toContain('GOOGLE_MAPS_KEY');
  });

  it('drops an answer that arrives after a week change and aborts the old request', async () => {
    const { calls, queue } = await setup();
    queue.load(WEEK, stopsFor(['MON', [AGENT_A]]), null);
    queue.load('2026-12-21', stopsFor(['MON', [AGENT_B]]), null);
    expect(calls[0].signal?.aborted).toBe(true);
    expect(calls).toHaveLength(2);
    calls[0].answer(ok(routeOf(calls[0].stops)));
    await flush();
    expect(queue.states().MON.status).toBe('asking');
    expect(queue.states().MON.stopsKey).toBe('900002');
    calls[1].answer(ok(routeOf(calls[1].stops)));
    await flush();
    expect(queue.states().MON.route?.orderedStops[0].agentNumber).toBe(
      '900002',
    );
  });

  it('drops the answer, aborts and empties the queue on a server switch', async () => {
    const { calls, queue, session } = await setup();
    queue.load(WEEK, stopsFor(['MON', [AGENT_A]], ['TUE', [AGENT_B]]), null);
    await session.switchServer('FL');
    expect(calls[0].signal?.aborted).toBe(true);
    calls[0].answer(ok(routeOf(calls[0].stops)));
    await flush();
    expect(calls).toHaveLength(1);
    expect(queue.states().MON.status).toBe('idle');
    queue.load(WEEK, stopsFor(['MON', [AGENT_A]]), null);
    expect(calls).toHaveLength(1);
  });

  it('drops the answer and empties the queue on sign-out and on close', async () => {
    const { calls, queue, session } = await setup();
    queue.load(WEEK, stopsFor(['MON', [AGENT_A]], ['TUE', [AGENT_B]]), null);
    await session.signOut();
    calls[0].answer(ok(routeOf(calls[0].stops)));
    await flush();
    expect(calls).toHaveLength(1);
    expect(queue.states().MON.status).toBe('idle');

    const second = await setup();
    second.queue.load(WEEK, stopsFor(['MON', [AGENT_A]]), null);
    second.queue.close();
    expect(second.calls[0].signal?.aborted).toBe(true);
    second.calls[0].answer(ok(routeOf(second.calls[0].stops)));
    await flush();
    expect(second.queue.states().MON.status).toBe('idle');
  });
});
