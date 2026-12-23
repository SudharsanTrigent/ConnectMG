/**
 * Jest setup for the U3 tests. Replaces the document picker and
 * react-native-blob-util with test doubles, and, for tests under
 * `__tests__/u3-prospects/` only, replaces fetch, XMLHttpRequest and WebSocket
 * with fakes that record the call and throw (NFR6.1).
 */
import { resetDocuments } from './mocks/documents';
import { installNetworkFakes, removeNetworkFakes } from './mocks/network';

jest.mock(
  '@react-native-documents/picker',
  () => require('./mocks/documents').pickerModule,
);

jest.mock(
  'react-native-blob-util',
  () => require('./mocks/documents').blobUtilModule,
);

function isU3Test(): boolean {
  return (expect.getState().testPath ?? '').includes(
    '/__tests__/u3-prospects/',
  );
}

beforeEach(() => {
  resetDocuments();
  if (isU3Test()) {
    installNetworkFakes();
  }
});

afterEach(() => {
  if (isU3Test()) {
    removeNetworkFakes();
  }
});
