/**
 * Jest setup for the U4 tests. Replaces the WebView with a test double that
 * records the messages sent to the page and can send `mapReady` and
 * `centreMoved`. The network stays closed (U1 setup); Google calls are answered
 * by fixtures in each test.
 */
import { resetWebview } from './mocks/webview';

jest.mock(
  'react-native-webview',
  () => require('./mocks/webview').webviewModule,
);

beforeEach(() => {
  resetWebview();
});
