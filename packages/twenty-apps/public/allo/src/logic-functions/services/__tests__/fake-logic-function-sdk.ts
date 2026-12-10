import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';

type FakeConnectionState =
  | { status: 'connected'; accessToken: string }
  | { status: 'disconnected' }
  | { status: 'unreadable'; error: Error };

type KeyValueOperation = 'get' | 'set' | 'delete';

const values = new Map<string, unknown>();
const connections = new Map<string, FakeConnectionState>();
const listingFailures: Error[] = [];
const keyValueFailures = new Map<string, Error>();
const connectionReads: string[] = [];

const failIfBrokenOrThrow = ({
  operation,
  key,
}: {
  operation: KeyValueOperation;
  key: string;
}) => {
  const failure = keyValueFailures.get(`${operation} ${key}`);

  if (isDefined(failure)) {
    throw failure;
  }
};

export const fakeLogicFunctionSdk = {
  values,
  connectionReads,
  reset: () => {
    values.clear();
    connectionReads.length = 0;
    connections.clear();
    listingFailures.length = 0;
    keyValueFailures.clear();
  },
  setConnection: ({ id, accessToken }: { id: string; accessToken: string }) => {
    connections.set(id, { status: 'connected', accessToken });
  },
  // Twenty clears the token and archives the row, so the connection can no longer be refreshed
  disconnectConnection: (id: string) => {
    connections.set(id, { status: 'disconnected' });
  },
  breakConnection: ({ id, error }: { id: string; error: Error }) => {
    connections.set(id, { status: 'unreadable', error });
  },
  removeConnection: (id: string) => {
    connections.delete(id);
  },
  breakListing: (error: Error) => {
    listingFailures.push(error);
  },
  breakKv: ({
    operation,
    key,
    error,
  }: {
    operation: KeyValueOperation;
    key: string;
    error: Error;
  }) => {
    keyValueFailures.set(`${operation} ${key}`, error);
  },
  module: {
    kv: {
      get: async (key: string) => {
        failIfBrokenOrThrow({ operation: 'get', key });

        return values.get(key) ?? null;
      },
      set: async (key: string, value: unknown) => {
        failIfBrokenOrThrow({ operation: 'set', key });
        values.set(key, value);
      },
      delete: async (key: string) => {
        failIfBrokenOrThrow({ operation: 'delete', key });

        return values.delete(key);
      },
    },
    getConnection: async (id: string) => {
      connectionReads.push(id);

      const connection = connections.get(id);

      if (!isDefined(connection)) {
        throw new Error(`getConnection() failed: Connection ${id} not found`);
      }

      if (connection.status === 'disconnected') {
        throw new Error(
          `getConnection() failed: Connection ${id} could not be refreshed; ask the user to reconnect`,
        );
      }

      if (connection.status === 'unreadable') {
        throw connection.error;
      }

      return {
        id,
        providerName: ALLO_CONNECTION_PROVIDER_NAME,
        accessToken: connection.accessToken,
      };
    },
    listConnections: async ({ providerName }: { providerName?: string }) => {
      const [listingFailure] = listingFailures;

      if (isDefined(listingFailure)) {
        throw listingFailure;
      }

      if (providerName !== ALLO_CONNECTION_PROVIDER_NAME) {
        return [];
      }

      return [...connections]
        .filter(([, connection]) => connection.status !== 'disconnected')
        .map(([id]) => ({ id, providerName }));
    },
  },
};
