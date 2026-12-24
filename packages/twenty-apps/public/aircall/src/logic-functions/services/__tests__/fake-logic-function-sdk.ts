import { isDefined } from 'twenty-sdk/utils';

import { AIRCALL_CONNECTION_PROVIDER_NAME } from 'src/constants/aircall-connection-provider-name.constant';

type FakeJob = { payload: object; jobId?: string };

type AuthFailureReport = { connectionId: string; reason?: string };

const WORKSPACE_ID = '3f1c9a52-7b64-4e0d-9c1a-2d5e8f7a6b40';

const values = new Map<string, unknown>();
const claims = new Set<string>();
const accessTokens = new Map<string, string>();
const authFailureReports: AuthFailureReport[] = [];
const jobs: FakeJob[] = [];
const keysFailingToDelete = new Set<string>();
const connectionAnswerDelays: Promise<void>[] = [];

export const fakeLogicFunctionSdk = {
  values,
  claims,
  accessTokens,
  authFailureReports,
  jobs,
  keysFailingToDelete,
  connectionAnswerDelays,
  reset: () => {
    values.clear();
    claims.clear();
    accessTokens.clear();
    authFailureReports.length = 0;
    jobs.length = 0;
    keysFailingToDelete.clear();
    connectionAnswerDelays.length = 0;
  },
  module: {
    kv: {
      get: async (key: string, options?: { scope?: string }) => {
        if (options?.scope === 'SERVER') {
          return claims.has(key) ? WORKSPACE_ID : null;
        }

        return values.get(key) ?? null;
      },
      set: async (
        key: string,
        value: unknown,
        options?: { scope?: string },
      ) => {
        if (options?.scope === 'SERVER') {
          claims.add(key);

          return;
        }

        values.set(key, value);
      },
      delete: async (key: string, options?: { scope?: string }) => {
        if (keysFailingToDelete.has(key)) {
          throw new Error(`Could not delete ${key}`);
        }

        return options?.scope === 'SERVER'
          ? claims.delete(key)
          : values.delete(key);
      },
    },
    getConnection: async (id: string) => {
      const accessToken = accessTokens.get(id);

      await connectionAnswerDelays.shift();

      if (!isDefined(accessToken)) {
        throw new Error(`Connection ${id} not found`);
      }

      return { id, accessToken };
    },
    listConnections: async ({ providerName }: { providerName: string }) =>
      providerName === AIRCALL_CONNECTION_PROVIDER_NAME
        ? [...accessTokens.keys()].map((id) => ({ id }))
        : [],
    enqueueJobs: async (input: { jobs: FakeJob[] }) => {
      jobs.push(
        ...input.jobs.filter(
          ({ jobId }) =>
            !isDefined(jobId) || !jobs.some((job) => job.jobId === jobId),
        ),
      );
    },
    reportConnectionAuthFailure: async (report: AuthFailureReport) => {
      authFailureReports.push(report);
    },
  },
};
