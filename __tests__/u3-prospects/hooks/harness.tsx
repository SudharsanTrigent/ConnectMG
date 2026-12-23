import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { useProspects } from '../../../src/presentation/hooks/prospects/useProspects';
import { givePickerFile } from '../mocks/documents';
import type { FakeFile } from '../mocks/documents';

type Hook = ReturnType<typeof useProspects>;

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

export async function settle(rounds = 4): Promise<void> {
  for (let i = 0; i < rounds; i++) {
    await ReactTestRenderer.act(async () => {
      await new Promise(resolve => setTimeout(resolve, 15));
    });
  }
}

export async function unmountAll(): Promise<void> {
  const trees = mounted.splice(0, mounted.length);
  await ReactTestRenderer.act(async () => {
    trees.forEach(tree => tree.unmount());
  });
}

/** Mounts the hook alone; `hook()` returns its latest value. */
export async function mountProspects() {
  const ref: { current: Hook | null } = { current: null };
  function Probe() {
    ref.current = useProspects();
    return null;
  }
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<Probe />);
  });
  mounted.push(renderer);
  await settle();
  const hook = (): Hook => ref.current as Hook;
  const run = async (action: () => unknown): Promise<void> => {
    await ReactTestRenderer.act(async () => {
      await action();
    });
    await settle();
  };
  /** Registers a fixture as the next pick and runs Browse Files. */
  const importFile = (name: string, content: FakeFile) => {
    givePickerFile(name, content);
    return run(() => hook().browse());
  };
  return { hook, run, importFile, renderer };
}
