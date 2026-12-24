import { type JSONWebKeySet } from 'jose';
import { isDefined } from 'twenty-sdk/utils';
import { vi } from 'vitest';

import { GOOGLE_ID_TOKEN_KEYS_URL } from 'src/logic-functions/constants/google-id-token-keys-url';

type GoogleChatApiCall = {
  httpMethod: string;
  path: string;
  query: Record<string, string>;
  body: Record<string, unknown>;
};

export const stubGoogleChatApi = ({
  googleIdTokenKeys,
  nextFailureStatuses = [],
  tokenFailure,
  mediaResponses = {},
  fileUploadStatus = 200,
}: {
  fileUploadStatus?: number;
  mediaResponses?: Record<string, () => Response>;
  googleIdTokenKeys?: JSONWebKeySet;
  nextFailureStatuses?: number[];
  tokenFailure?:
    | { status: number; error: string; errorDescription?: string }
    | 'UNREACHABLE';
} = {}): GoogleChatApiCall[] => {
  const calls: GoogleChatApiCall[] = [];
  const pendingFailures = [...nextFailureStatuses];

  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (input: string | URL, init: { method: string; body: unknown }) => {
        const url = new URL(input);

        if (url.href === GOOGLE_ID_TOKEN_KEYS_URL) {
          return { status: 200, json: async () => googleIdTokenKeys };
        }

        if (url.hostname === 'oauth2.googleapis.com') {
          if (tokenFailure === 'UNREACHABLE') {
            throw new TypeError('fetch failed');
          }

          if (isDefined(tokenFailure)) {
            return {
              ok: false,
              status: tokenFailure.status,
              json: async () => ({
                error: tokenFailure.error,
                error_description: tokenFailure.errorDescription,
              }),
            };
          }

          return {
            ok: true,
            status: 200,
            json: async () => ({ access_token: 'access-token' }),
          };
        }

        if (url.hostname === 'files.twenty.example') {
          calls.push({
            httpMethod: init.method,
            path: url.pathname,
            query: {},
            body: {},
          });

          return new Response(null, { status: fileUploadStatus });
        }

        const path = url.pathname.replace('/v1/', '');

        calls.push({
          httpMethod: init.method,
          path,
          query: Object.fromEntries(url.searchParams),
          body: isDefined(init.body) ? JSON.parse(String(init.body)) : {},
        });

        const mediaResponse = Object.entries(mediaResponses).find(
          ([mediaResourceName]) => path === `media/${mediaResourceName}`,
        );

        if (isDefined(mediaResponse)) {
          return mediaResponse[1]();
        }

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
          json: async () => ({
            name: `${path}/reply-${calls.length}`,
            nextChunkToken: `token-${calls.length}`,
          }),
        };
      },
    ),
  );

  return calls;
};
