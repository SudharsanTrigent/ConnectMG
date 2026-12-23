import React from 'react';
import { Text } from 'react-native';
import { fail, ok } from '../../../src/core/result';
import type { Result } from '../../../src/core/result';
import {
  EmptyState,
  ErrorState,
  PartialState,
  Skeleton,
} from '../../../src/presentation/components/StateBlocks';
import { useRemoteData } from '../../../src/presentation/hooks/useRemoteData';
import { flush, has, press, renderWithProviders, screenText } from './helpers';

declare const process: { cwd(): string };

function Probe({
  load,
  isEmpty,
}: {
  load: () => Promise<Result<string[]>>;
  isEmpty?: (value: string[]) => boolean;
}) {
  const remote = useRemoteData(load, { isEmpty });
  return (
    <>
      <Text testID="status">{remote.status}</Text>
      <Text testID="data">{(remote.data ?? []).join(',')}</Text>
      <Text testID="message">{remote.message ?? ''}</Text>
      <ErrorRetry onRetry={remote.retry} />
    </>
  );
}

function ErrorRetry({ onRetry }: { onRetry: () => void }) {
  return <ErrorState message="x" onRetry={onRetry} />;
}

describe('useRemoteData', () => {
  it('goes from loading to ready with the loaded data', async () => {
    const { renderer } = await renderWithProviders(
      <Probe load={async () => ok(['a', 'b'])} />,
    );
    expect(screenText(renderer)).toContain('ready');
    expect(screenText(renderer)).toContain('a,b');
  });

  it('reports empty when the loaded value is empty', async () => {
    const { renderer } = await renderWithProviders(
      <Probe load={async () => ok([])} isEmpty={value => value.length === 0} />,
    );
    expect(screenText(renderer)).toContain('empty');
  });

  it('shows loading first, then the error with a plain message', async () => {
    let finish: (r: Result<string[]>) => void = () => {};
    const load = () =>
      new Promise<Result<string[]>>(resolve => {
        finish = resolve;
      });
    const { renderer } = await renderWithProviders(<Probe load={load} />);
    expect(screenText(renderer)).toContain('loading');
    finish(fail({ kind: 'network' }));
    await flush();
    expect(screenText(renderer)).toContain('error');
    expect(screenText(renderer)).toContain('No connection');
  });

  it('keeps the loaded data when a later call fails, and Retry loads again', async () => {
    const answers: Array<Result<string[]>> = [
      ok(['kept']),
      fail({ kind: 'server', status: 500, message: 'Server error: 500' }),
      ok(['fresh']),
    ];
    let call = 0;
    const { renderer } = await renderWithProviders(
      <Probe load={async () => answers[call++]} />,
    );
    expect(screenText(renderer)).toContain('kept');
    await press(renderer, 'state-error-retry');
    expect(screenText(renderer)).toContain('error');
    expect(screenText(renderer)).toContain('kept');
    expect(screenText(renderer)).toContain('Server error: 500');
    await press(renderer, 'state-error-retry');
    expect(screenText(renderer)).toContain('ready');
    expect(screenText(renderer)).toContain('fresh');
  });
});

describe('state blocks', () => {
  it('renders Skeleton, EmptyState, ErrorState and PartialState with their actions', async () => {
    const onAction = jest.fn();
    const onRetry = jest.fn();
    const { renderer } = await renderWithProviders(
      <>
        <Skeleton lines={2} />
        <EmptyState
          message="Nothing here"
          actionLabel="Add one"
          onAction={onAction}
        />
        <ErrorState message="Went wrong" onRetry={onRetry} />
        <PartialState failedParts={['Visits', 'Stats']} onRetry={onRetry}>
          <Text>Loaded part</Text>
        </PartialState>
      </>,
    );
    expect(has(renderer, 'state-skeleton')).toBe(true);
    await press(renderer, 'state-empty-action');
    await press(renderer, 'state-error-retry');
    await press(renderer, 'state-partial-retry');
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledTimes(2);
    expect(screenText(renderer)).toContain('Could not load: Visits, Stats');
    expect(screenText(renderer)).toContain('Loaded part');
  });

  it('shows no banner when every part loaded', async () => {
    const { renderer } = await renderWithProviders(
      <PartialState failedParts={[]} onRetry={jest.fn()}>
        <Text>All here</Text>
      </PartialState>,
    );
    expect(has(renderer, 'state-partial-banner')).toBe(false);
  });
});

describe('no screen writes a color value', () => {
  it('finds no color literal in src/presentation', () => {
    const fs = jest.requireActual<{
      readdirSync(
        path: string,
        options: { withFileTypes: true },
      ): Array<{
        name: string;
        isDirectory(): boolean;
      }>;
      readFileSync(path: string, encoding: 'utf8'): string;
    }>('fs');
    const root = `${process.cwd()}/src/presentation`;
    const files: string[] = [];
    const walk = (dir: string): void => {
      fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) {
          walk(path);
        } else if (
          /\.tsx?$/.test(entry.name) &&
          // The generated map page (U4) is a separate web page that draws pins; it cannot read theme tokens.
          !path.includes('/assets/map/')
        ) {
          files.push(path);
        }
      });
    };
    walk(root);
    expect(files.length).toBeGreaterThan(10);
    const color =
      /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|['"](white|black|red|blue|green|gray|grey|transparent)['"]/;
    const offenders = files.filter(file =>
      color.test(fs.readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });
});
