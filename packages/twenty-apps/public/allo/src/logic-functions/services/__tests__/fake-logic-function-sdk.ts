import { type EnqueueJobsInput } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';

type FakeConnectionState = {
  externalAccountId: string | null;
  authFailedAt?: string | null;
} & (
  | { status: 'connected'; accessToken: string }
  | { status: 'unreadable'; error: Error }
);

const CLAIMING_WORKSPACE_ID = '3f1c9a52-7b64-4e0d-9c1a-2d5e8f7a6b40';

type KeyValueOperation = 'get' | 'set' | 'delete';

const values = new Map<string, unknown>();
const serverClaims = new Set<string>();
const connections = new Map<string, FakeConnectionState>();
const keyValueFailures = new Map<string, Error>();
const authFailureReports: { connectionId: string; reason?: string }[] = [];
const enqueuedJobs: EnqueueJobsInput[] = [];
const authFailureReporting: { failure: Error | null } = { failure: null };
const connectionListing: { failure: Error | null } = { failure: null };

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
  enqueuedJobs,
  reset: () => {
    values.clear();
    serverClaims.clear();
    connections.clear();
    keyValueFailures.clear();
    authFailureReports.length = 0;
    enqueuedJobs.length = 0;
    authFailureReporting.failure = null;
    connectionListing.failure = null;
  },
  breakListConnections: (error: Error) => {
    connectionListing.failure = error;
  },
  breakAuthFailureReporting: (error: Error) => {
    authFailureReporting.failure = error;
  },
  setConnection: ({
    id,
    accessToken,
    externalAccountId = null,
    authFailedAt = null,
  }: {
    id: string;
    accessToken: string;
    externalAccountId?: string | null;
    authFailedAt?: string | null;
  }) => {
    connections.set(id, {
      status: 'connected',
      accessToken,
      externalAccountId,
      authFailedAt,
    });
  },
  breakConnection: ({ id, error }: { id: string; error: Error }) => {
    connections.set(id, {
      status: 'unreadable',
      error,
      externalAccountId: null,
    });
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
    enqueueJobs: async (input: EnqueueJobsInput) => {
      enqueuedJobs.push(input);
    },
    kv: {
      get: async (key: string, options?: { scope?: string }) => {
        failIfBrokenOrThrow({ operation: 'get', key });

        if (options?.scope === 'SERVER') {
          return serverClaims.has(key) ? CLAIMING_WORKSPACE_ID : null;
        }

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
        providerName: ALLO_CONNECTION_PROVIDER_NAME,
        accessToken: connection.accessToken,
      };
    },
    listConnections: async ({ providerName }: { providerName?: string }) => {
      if (isDefined(connectionListing.failure)) {
        throw connectionListing.failure;
      }

      return providerName === ALLO_CONNECTION_PROVIDER_NAME
        ? [...connections.entries()].map(
            ([id, { externalAccountId, authFailedAt = null }]) => ({
              id,
              providerName,
              name: `Allo ${id}`,
              externalAccountId,
              authFailedAt,
            }),
          )
        : [];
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
