import React, { forwardRef, useEffect, useImperativeHandle } from 'react';

/**
 * Test double for react-native-webview. It records every message the app sends
 * to the page, keeps the props of each mounted WebView, and lets a test send
 * `mapReady`, `centreMoved` or any other page message.
 */
export interface WebViewInstance {
  props: Record<string, any>;
  /** Raw strings sent through `postMessage`, in order. */
  sent: string[];
  mounted: boolean;
  reloads: number;
}

export const webviewControl: { instances: WebViewInstance[] } = {
  instances: [],
};

export function resetWebview(): void {
  webviewControl.instances = [];
}

export function liveInstances(): WebViewInstance[] {
  return webviewControl.instances.filter(instance => instance.mounted);
}

/** The messages one WebView received, parsed. */
export function sentTo(instance: WebViewInstance): any[] {
  return instance.sent.map(text => JSON.parse(text));
}

/** Sends a message from the page to the app (a string is sent as it is). */
export function fromPage(
  instance: WebViewInstance,
  message: unknown,
  { raw = false }: { raw?: boolean } = {},
): void {
  const data = raw ? (message as string) : JSON.stringify(message);
  instance.props.onMessage?.({ nativeEvent: { data } });
}

/** True when the app would let the WebView load this address. */
export function allowsLoad(instance: WebViewInstance, url: string): boolean {
  const handler = instance.props.onShouldStartLoadWithRequest;
  if (typeof handler !== 'function') {
    return true;
  }
  return handler({ url, navigationType: 'click', isTopFrame: true }) !== false;
}

const WebViewDouble = forwardRef<any, Record<string, any>>((props, ref) => {
  const instance = React.useRef<WebViewInstance | null>(null);
  if (instance.current === null) {
    instance.current = { props, sent: [], mounted: true, reloads: 0 };
    webviewControl.instances.push(instance.current);
  }
  instance.current.props = props;
  useImperativeHandle(ref, () => ({
    postMessage: (text: string) => {
      instance.current?.sent.push(text);
    },
    reload: () => {
      if (instance.current) {
        instance.current.reloads += 1;
      }
    },
  }));
  useEffect(() => {
    const current = instance.current;
    return () => {
      if (current) {
        current.mounted = false;
      }
    };
  }, []);
  return React.createElement('WebViewDouble', {
    testID: props.testID,
    source: props.source,
  });
});

export const webviewModule = {
  __esModule: true,
  default: WebViewDouble,
  WebView: WebViewDouble,
};
