import { http, HttpResponse } from 'msw';
import request from 'supertest';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { googleTokenHandlers } from 'test/integration/google/mocks/google-token-handlers.util';
import { buildAppleWorkspaceOrigin } from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
import { readFlowCookie } from 'test/integration/metadata/suites/connection-provider/utils/read-flow-cookie.util';
import { microsoftAuthHandlers } from 'test/integration/microsoft/mocks/microsoft-auth-handlers.util';
import { deleteConfigVariable } from 'test/integration/twenty-config/utils/delete-config-variable.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';

const EMAIL = 'jane.austen@apple.dev';
const CALLBACK_HOST = 'localhost:3000';
const REFUSED_MESSAGE =
  'Sign-in expired or was started in another browser. Please try again.';

describe.each([
  {
    provider: 'google',
    authorizationHostname: 'accounts.google.com',
    getHandlers: () => [
      ...googleTokenHandlers(),
      http.get('https://www.googleapis.com/oauth2/v3/userinfo', () =>
        HttpResponse.json({
          sub: 'google-user-id',
          name: 'Jane Austen',
          given_name: 'Jane',
          family_name: 'Austen',
          email: EMAIL,
          email_verified: true,
        }),
      ),
    ],
  },
  {
    provider: 'microsoft',
    authorizationHostname: 'login.microsoftonline.com',
    getHandlers: () => microsoftAuthHandlers(EMAIL),
  },
])(
  '$provider sign-in browser binding',
  ({ provider, authorizationHostname, getHandlers }) => {
    const httpMock = setupHttpMock();
    const client = request(`http://localhost:${APP_PORT}`);
    const startPath = `/auth/${provider}`;

    const startSignIn = async () => {
      const response = await client
        .get(startPath)
        .set('Host', CALLBACK_HOST)
        .query({ action: 'list-available-workspaces' })
        .expect(302);
      const authorizationUrl = new URL(response.headers.location);
      const state = authorizationUrl.searchParams.get('state');
      const flowCookie = readFlowCookie(response, 'signIn');

      expect(authorizationUrl.hostname).toBe(authorizationHostname);
      assertIsDefinedOrThrow(state);
      assertIsDefinedOrThrow(flowCookie);

      return { state, flowCookie };
    };

    const completeSignIn = async ({
      state,
      flowCookie,
    }: {
      state: string;
      flowCookie?: string;
    }) => {
      const response = await client
        .get(`${startPath}/redirect`)
        .set({
          Host: CALLBACK_HOST,
          ...(flowCookie ? { Cookie: flowCookie } : {}),
        })
        .query({ code: 'mock-authorization-code', state })
        .expect(302);

      return new URL(response.headers.location);
    };

    beforeAll(async () => {
      await updateConfigVariable({
        input: { key: 'AUTH_MICROSOFT_ENABLED', value: true },
      });
    });

    afterAll(async () => {
      await deleteConfigVariable({ input: { key: 'AUTH_MICROSOFT_ENABLED' } });
    });

    beforeEach(() => {
      httpMock.use(...getHandlers());
    });

    it('signs in the browser that started the sign-in', async () => {
      const redirect = await completeSignIn(await startSignIn());

      expect(redirect.searchParams.has('errorMessage')).toBe(false);
      expect(redirect.hash).toContain('ssoExchangeToken=');
    });

    it('refuses a browser that did not start any sign-in', async () => {
      const { state } = await startSignIn();
      const redirect = await completeSignIn({ state });

      expect(redirect.searchParams.get('errorMessage')).toBe(REFUSED_MESSAGE);
      expect(redirect.hash).toBe('');
    });

    it('refuses a browser that started another sign-in', async () => {
      const { state } = await startSignIn();
      const { flowCookie } = await startSignIn();
      const redirect = await completeSignIn({ state, flowCookie });

      expect(redirect.searchParams.get('errorMessage')).toBe(REFUSED_MESSAGE);
      expect(redirect.hash).toBe('');
    });

    it('refuses a state without a nonce', async () => {
      const { flowCookie } = await startSignIn();
      const redirect = await completeSignIn({ state: '{}', flowCookie });

      expect(redirect.searchParams.get('errorMessage')).toBe(REFUSED_MESSAGE);
    });

    it('moves a sign-in started on a workspace host to the callback host once', async () => {
      const workspaceHost = new URL(buildAppleWorkspaceOrigin()).host;
      const response = await client
        .get(startPath)
        .set('Host', workspaceHost)
        .query({ action: 'list-available-workspaces', returnToPath: '/tasks' })
        .expect(302);
      const callbackHostUrl = new URL(response.headers.location);

      expect(callbackHostUrl.host).toBe(CALLBACK_HOST);
      expect(callbackHostUrl.pathname).toBe(startPath);
      expect(callbackHostUrl.searchParams.get('action')).toBe(
        'list-available-workspaces',
      );
      expect(callbackHostUrl.searchParams.get('returnToPath')).toBe('/tasks');
      expect(readFlowCookie(response, 'signIn')).toBeUndefined();

      const secondResponse = await client
        .get(`${callbackHostUrl.pathname}${callbackHostUrl.search}`)
        .set('Host', workspaceHost)
        .expect(302);

      expect(new URL(secondResponse.headers.location).hostname).toBe(
        authorizationHostname,
      );
    });
  },
);
