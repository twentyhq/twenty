import { isDefined } from 'twenty-sdk/utils';

type FakeConnectionState =
  | { status: 'connected'; accessToken: string }
  | { status: 'unreadable'; error: Error };

type KeyValueOperation = 'get' | 'set' | 'delete';

const values = new Map<string, unknown>();
const serverClaims = new Set<string>();
const connections = new Map<string, FakeConnectionState>();
const keyValueFailures = new Map<string, Error>();
const authFailureReports: { connectionId: string; reason?: string }[] = [];
const authFailureReporting: { failure: Error | null } = { failure: null };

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
  serverClaims,
  authFailureReports,
  reset: () => {
    values.clear();
    serverClaims.clear();
    connections.clear();
    keyValueFailures.clear();
    authFailureReports.length = 0;
    authFailureReporting.failure = null;
  },
  breakAuthFailureReporting: (error: Error) => {
    authFailureReporting.failure = error;
  },
  setConnection: ({ id, accessToken }: { id: string; accessToken: string }) => {
    connections.set(id, { status: 'connected', accessToken });
  },
  breakConnection: ({ id, error }: { id: string; error: Error }) => {
    connections.set(id, { status: 'unreadable', error });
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
      set: async (
        key: string,
        value: unknown,
        options?: { scope?: string },
      ) => {
        failIfBrokenOrThrow({ operation: 'set', key });

        if (options?.scope === 'SERVER') {
          serverClaims.add(key);

          return;
        }

        values.set(key, value);
      },
      delete: async (key: string, options?: { scope?: string }) => {
        failIfBrokenOrThrow({ operation: 'delete', key });

        return options?.scope === 'SERVER'
          ? serverClaims.delete(key)
          : values.delete(key);
      },
    },
    getConnection: async (id: string) => {
      const connection = connections.get(id);

      if (!isDefined(connection)) {
        throw new Error(`getConnection() failed: Connection ${id} not found`);
      }

      if (connection.status === 'unreadable') {
        throw connection.error;
      }

      return {
        id,
        providerName: 'allo',
        accessToken: connection.accessToken,
      };
    },
    reportConnectionAuthFailure: async (report: {
      connectionId: string;
      reason?: string;
    }) => {
      if (isDefined(authFailureReporting.failure)) {
        throw authFailureReporting.failure;
      }

      authFailureReports.push(report);
    },
  },
};
