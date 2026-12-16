import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';
import { createSession } from '../../../src/domain/session';
import type { Session, SessionDeps } from '../../../src/domain/session';
import { createThemeStore } from '../../../src/domain/theme';
import type { ThemeStore } from '../../../src/domain/theme';
import { SessionProvider } from '../../../src/presentation/providers/SessionProvider';
import { ThemeProvider } from '../../../src/presentation/providers/ThemeProvider';

export interface Rendered {
  renderer: ReactTestRenderer.ReactTestRenderer;
  session: Session;
  theme: ThemeStore;
}

/** Renders the element inside the Theme and Session providers. */
export async function renderWithProviders(
  element: React.ReactElement,
  options: {
    session?: Session;
    theme?: ThemeStore;
    deps?: Partial<SessionDeps>;
  } = {},
): Promise<Rendered> {
  const session = options.session ?? createSession(options.deps);
  const theme = options.theme ?? createThemeStore();
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider store={theme}>
        <SessionProvider session={session}>{element}</SessionProvider>
      </ThemeProvider>,
    );
  });
  return { renderer, session, theme };
}

export function find(
  renderer: ReactTestRenderer.ReactTestRenderer,
  testID: string,
): ReactTestInstance | undefined {
  return renderer.root.findAll(
    node => node.props.testID === testID && typeof node.type === 'string',
  )[0];
}

export function has(
  renderer: ReactTestRenderer.ReactTestRenderer,
  testID: string,
): boolean {
  return find(renderer, testID) !== undefined;
}

function handlerNode(
  renderer: ReactTestRenderer.ReactTestRenderer,
  testID: string,
  handler: string,
): ReactTestInstance {
  const node = renderer.root.findAll(
    n => n.props.testID === testID && typeof n.props[handler] === 'function',
  )[0];
  if (!node) {
    throw new Error(`No element ${testID} with ${handler}`);
  }
  return node;
}

export async function press(
  renderer: ReactTestRenderer.ReactTestRenderer,
  testID: string,
): Promise<void> {
  const node = handlerNode(renderer, testID, 'onPress');
  await ReactTestRenderer.act(async () => {
    node.props.onPress();
  });
}

export async function type(
  renderer: ReactTestRenderer.ReactTestRenderer,
  testID: string,
  text: string,
): Promise<void> {
  const node = handlerNode(renderer, testID, 'onChangeText');
  await ReactTestRenderer.act(async () => {
    node.props.onChangeText(text);
  });
}

function collect(node: unknown, out: string[]): void {
  if (typeof node === 'string') {
    out.push(node);
  } else if (Array.isArray(node)) {
    node.forEach(child => collect(child, out));
  } else if (node && typeof node === 'object') {
    collect((node as { children?: unknown }).children, out);
  }
}

/** All visible text on screen, joined by a space. */
export function screenText(
  renderer: ReactTestRenderer.ReactTestRenderer,
): string {
  const out: string[] = [];
  collect(renderer.toJSON(), out);
  return out.join(' ');
}

export async function flush(): Promise<void> {
  await ReactTestRenderer.act(async () => {
    await Promise.resolve();
  });
}
