import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Text, View } from 'react-native';
import WebView from 'react-native-webview';
import { readConfig } from '../../config/config';
import { MAP_BASE_URL } from '../../config/settings';
import type { AgentSummary } from '../../domain/agents';
import type { LatLng } from '../../core/geo';
import type { Centre } from '../../domain/callPlan';
import type { ThemeTokens } from '../../domain/theme';
import { useThemedStyles } from '../providers/useThemedStyles';
import { buildMapHtml, createMapChannel, parsePageMessage } from './mapBridge';
import type { MapMode, RoutePin } from './mapBridge';

export const MSG_MAP_MISSING_KEY =
  'Map is not available: the setting GOOGLE_MAPS_KEY is missing';
export const MSG_MAP_BAD_KEY =
  'Map is not available: the setting GOOGLE_MAPS_KEY is not valid';
export const MSG_MAP_FAILED = 'Map is not available';

// The base address and the Google hosts only (security-design, WebView settings).
const ORIGINS = [
  'https://connectmg.local',
  'https://maps.googleapis.com',
  'https://maps.gstatic.com',
  'https://*.googleapis.com',
  'https://*.gstatic.com',
];

const makeStyles = (t: ThemeTokens) => ({
  box: {
    flex: 1,
    minHeight: 240,
    borderRadius: 12,
    overflow: 'hidden' as const,
    backgroundColor: t.tintNeutral,
  },
  hidden: { display: 'none' as const },
  web: { flex: 1, backgroundColor: t.tintNeutral },
  message: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 16,
  },
  messageText: {
    fontSize: 16,
    color: t.textSecondary,
    textAlign: 'center' as const,
  },
});

interface Props {
  testID: string;
  centre?: Centre | null;
  zoom?: number;
  agents?: AgentSummary[];
  /** Numbers of the scheduled agents, drawn in the scheduled colour. */
  scheduled?: string[];
  /** The map is kept mounted while hidden; it says `show` when it becomes visible. */
  visible?: boolean;
  onCentreMoved?: (centre: Centre) => void;
  /** `route` turns on the numbered pins and `pinTapped` (Optimize Routes and Work). */
  mode?: MapMode;
  /** The selected day's line. Keep the array stable between renders. */
  routeLine?: LatLng[];
  /** The selected day's numbered pins. Keep the array stable between renders. */
  numberedPins?: RoutePin[];
  /** Agent numbers of the ticked visits. */
  ticked?: string[];
  /** The selected pin, or null. */
  selectedAgent?: string | null;
  onPinTapped?: (agentNumber: string) => void;
}

function readKey(): string | null {
  const config = readConfig();
  return config.ok ? config.value.mapsKey : null;
}

/**
 * The map page in a WebView (NFR1.6 to NFR1.8, NFR1.15, NFR7.2, NFR7.8). Without
 * a usable key, or when the page fails, it shows "Map is not available" and the
 * rest of the screen keeps working.
 */
export function MapView({
  testID,
  centre = null,
  zoom = 12,
  agents,
  scheduled = [],
  visible = true,
  onCentreMoved,
  mode = 'browse',
  routeLine,
  numberedPins,
  ticked,
  selectedAgent,
  onPinTapped,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const webRef = useRef<WebView<unknown>>(null);
  const key = useMemo(readKey, []);
  const html = useMemo(() => buildMapHtml(key), [key]);
  const [failed, setFailed] = useState(false);
  const [reloads, setReloads] = useState(0);
  const loadedOnce = useRef(false);
  const channel = useMemo(
    () =>
      createMapChannel(text => {
        webRef.current?.postMessage(text);
      }),
    [],
  );
  const scheduledText = scheduled.join(',');
  const scheduledRef = useRef(scheduled);
  scheduledRef.current = scheduled;

  useEffect(() => {
    if (centre) {
      channel.setCentre(centre.latitude, centre.longitude, zoom);
    }
  }, [channel, centre, zoom]);

  useEffect(() => {
    // When the agents change, the scheduled numbers travel with them.
    if (agents !== undefined) {
      channel.setAgents(agents, scheduledRef.current);
    }
  }, [channel, agents]);

  const lastSentSchedule = useRef<string | null>(null);
  useEffect(() => {
    if (lastSentSchedule.current !== null) {
      channel.setScheduled(scheduledRef.current);
    }
    lastSentSchedule.current = scheduledText;
  }, [channel, scheduledText]);

  useEffect(() => {
    if (visible) {
      channel.show();
    }
  }, [channel, visible]);

  // Route mode (U5). On Set Region and Search Results none of this is sent.
  useEffect(() => {
    if (mode === 'route') {
      channel.setMode('route');
    }
  }, [channel, mode]);

  useEffect(() => {
    if (routeLine !== undefined) {
      channel.setRouteLine(routeLine);
    }
  }, [channel, routeLine]);

  useEffect(() => {
    if (numberedPins !== undefined) {
      channel.setNumberedPins(numberedPins);
    }
  }, [channel, numberedPins]);

  // One message per changed tick (NFR7.7).
  const sentTicks = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (ticked === undefined) {
      return;
    }
    const now = new Set(ticked);
    now.forEach(agent => {
      if (!sentTicks.current.has(agent)) {
        channel.setTick(agent, true);
      }
    });
    sentTicks.current.forEach(agent => {
      if (!now.has(agent)) {
        channel.setTick(agent, false);
      }
    });
    sentTicks.current = now;
  }, [channel, ticked]);

  useEffect(() => {
    if (selectedAgent !== undefined) {
      channel.selectPin(selectedAgent);
    }
  }, [channel, selectedAgent]);

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const pinsRef = useRef(numberedPins);
  pinsRef.current = numberedPins;

  const onMessage = useCallback(
    (event: { nativeEvent: { data: string } }) => {
      const message = parsePageMessage(event.nativeEvent.data);
      if (message === null) {
        return;
      }
      if (message.type === 'mapReady') {
        channel.ready();
      } else if (message.type === 'pinTapped') {
        // Accepted only in route mode and only for an agent on the shown day (NFR1.11).
        if (
          modeRef.current === 'route' &&
          (pinsRef.current ?? []).some(p => p.agentNumber === message.agent)
        ) {
          onPinTapped?.(message.agent);
        }
      } else if (onCentreMoved) {
        onCentreMoved({ latitude: message.lat, longitude: message.lng });
      }
    },
    [channel, onCentreMoved, onPinTapped],
  );

  const onShouldStart = useCallback(
    (request: { url: string; isTopFrame?: boolean }): boolean => {
      if (request.isTopFrame === false) {
        return true;
      }
      // Only the first load of the page at the base address is allowed.
      const first =
        !loadedOnce.current &&
        (request.url === MAP_BASE_URL || request.url === 'about:blank');
      return first;
    },
    [],
  );

  const lost = useCallback(() => {
    // A lost WebView process: start the page again; it resends its state on mapReady.
    channel.reset();
    loadedOnce.current = false;
    // A new WebView (new key) loads the page again.
    setReloads(count => count + 1);
  }, [channel]);

  const unavailable = (text: string) => (
    <View testID={`${testID}-unavailable`} style={styles.message}>
      <Text style={styles.messageText}>{text}</Text>
    </View>
  );

  let body: React.ReactNode;
  if (html === null) {
    body = unavailable(key === null ? MSG_MAP_MISSING_KEY : MSG_MAP_BAD_KEY);
  } else if (failed) {
    body = unavailable(MSG_MAP_FAILED);
  } else {
    body = (
      // The type parameter works around WebView<undefined> collapsing its props to never.
      <WebView<unknown>
        key={reloads}
        ref={webRef}
        testID={`${testID}-web`}
        source={{ html, baseUrl: MAP_BASE_URL }}
        originWhitelist={ORIGINS}
        onMessage={onMessage}
        onShouldStartLoadWithRequest={onShouldStart}
        onLoadEnd={() => {
          loadedOnce.current = true;
        }}
        onError={() => setFailed(true)}
        onHttpError={() => setFailed(true)}
        onContentProcessDidTerminate={lost}
        onRenderProcessGone={lost}
        javaScriptEnabled
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        javaScriptCanOpenWindowsAutomatically={false}
        webviewDebuggingEnabled={__DEV__}
        style={styles.web}
      />
    );
  }
  return (
    <View
      testID={testID}
      accessibilityLabel="Map"
      style={[styles.box, visible ? null : styles.hidden]}
    >
      {body}
    </View>
  );
}
