import { isDefined } from 'twenty-sdk/utils';
import { vi } from 'vitest';

type GoogleChatApiCall = {
  httpMethod: string;
  path: string;
  query: Record<string, string>;
  body: Record<string, unknown>;
};

export const stubGoogleChatApi = ({
  failures = [],
}: {
  // Statuses answered to the next message writes, in order
  failures?: number[];
} = {}): GoogleChatApiCall[] => {
  const calls: GoogleChatApiCall[] = [];
  const pendingFailures = [...failures];

  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (input: string | URL, init: { method: string; body: unknown }) => {
        const url = new URL(input);

        if (url.hostname === 'oauth2.googleapis.com') {
          return {
            ok: true,
            status: 200,
            json: async () => ({ access_token: 'access-token' }),
          };
        }

        const path = url.pathname.replace('/v1/', '');

        calls.push({
          httpMethod: init.method,
          path,
          query: Object.fromEntries(url.searchParams),
          body: JSON.parse(String(init.body)),
        });

        const failureStatus = pendingFailures.shift();

        if (isDefined(failureStatus)) {
          return {
            ok: false,
            status: failureStatus,
            json: async () => ({
              error: { code: failureStatus, message: 'refused' },
            }),
          };
        }

        return {
          ok: true,
          status: 200,
          json: async () => ({ name: `${path}/reply-${calls.length}` }),
        };
      },
    ),
  );

  return calls;
};
