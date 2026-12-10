import { isDefined } from 'twenty-sdk/utils';

type FakeConnection = { id: string; accessToken: string | null };

type KvOperation = 'get' | 'set' | 'delete';

const values = new Map<string, unknown>();
const connections = new Map<string, FakeConnection | Error>();
const kvFailures = new Map<string, Error>();

const failIfBrokenOrThrow = ({
  operation,
  key,
}: {
  operation: KvOperation;
  key: string;
}) => {
  const failure = kvFailures.get(`${operation} ${key}`);

  if (isDefined(failure)) {
    throw failure;
  }
};

// Stands in for the kv and connection helpers of twenty-sdk/logic-function in vi.mock
export const fakeLogicFunctionSdk = {
  values,
  reset: () => {
    values.clear();
    connections.clear();
    kvFailures.clear();
  },
  setConnection: (connection: FakeConnection) => {
    connections.set(connection.id, connection);
  },
  breakConnection: ({ id, error }: { id: string; error: Error }) => {
    connections.set(id, error);
  },
  removeConnection: (id: string) => {
    connections.delete(id);
  },
  breakKv: ({
    operation,
    key,
    error,
  }: {
    operation: KvOperation;
    key: string;
    error: Error;
  }) => {
    kvFailures.set(`${operation} ${key}`, error);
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
      const connection = connections.get(id);

      if (connection instanceof Error) {
        throw connection;
      }

      if (!isDefined(connection)) {
        throw new Error(`Connection ${id} not found`);
      }

      return connection;
    },
    listConnections: async () =>
      [...connections.values()].filter(
        (connection): connection is FakeConnection =>
          !(connection instanceof Error),
      ),
  },
};
