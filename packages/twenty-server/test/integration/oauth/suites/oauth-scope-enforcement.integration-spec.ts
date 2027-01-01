import crypto from 'crypto';

import bcrypt from 'bcrypt';
import request from 'supertest';
import { authorizeApp } from 'test/integration/graphql/suites/user-session/utils/authorize-app.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { base64UrlEncode } from 'twenty-shared/utils';

import { type UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const REDIRECT_URI = 'https://example.com/callback';
const ALL_SCOPES = 'api profile';

const baseUrl = `http://localhost:${APP_PORT}`;

const postGraphql = (path: string, query: string) => (accessToken: string) =>
  request(baseUrl)
    .post(path)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ query });

const get = (path: string) => (accessToken: string) =>
  request(baseUrl).get(path).set('Authorization', `Bearer ${accessToken}`);

type SurfaceTestContext = {
  send: (accessToken: string) => request.Test;
  acceptedStatus: number;
  resourceMetadataPath?: string;
};

const SURFACES: EachTestingContext<SurfaceTestContext>[] = [
  {
    title: 'core GraphQL',
    context: {
      send: postGraphql(
        '/graphql',
        '{ companies(first: 1) { edges { node { id } } } }',
      ),
      acceptedStatus: 200,
    },
  },
  {
    title: 'metadata GraphQL',
    context: {
      send: postGraphql('/metadata', '{ currentWorkspace { id } }'),
      acceptedStatus: 200,
    },
  },
  {
    title: 'the current user of metadata GraphQL',
    context: {
      send: postGraphql('/metadata', '{ currentUser { id } }'),
      acceptedStatus: 200,
    },
  },
  {
    title: 'core REST',
    context: { send: get('/rest/companies?limit=1'), acceptedStatus: 200 },
  },
  {
    title: 'metadata REST',
    context: {
      send: get('/rest/metadata/objects?limit=1'),
      acceptedStatus: 200,
    },
  },
  {
    title: 'MCP',
    context: {
      send: (accessToken) =>
        request(baseUrl)
          .post('/mcp?mode=meta')
          .set('Authorization', `Bearer ${accessToken}`)
          .set('Accept', 'application/json, text/event-stream')
          .send({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      acceptedStatus: 200,
      resourceMetadataPath: '/.well-known/oauth-protected-resource/mcp',
    },
  },
  {
    title: 'files',
    context: {
      send: get(`/file/record-export/${crypto.randomUUID()}?token=unknown`),
      // An unknown export is a permission error of its own, without a scope challenge
      acceptedStatus: 403,
    },
  },
];

describe('OAuth scope enforcement', () => {
  const applicationUniversalIdentifiers: string[] = [];

  const registerClient = async () => {
    const { body } = await request(baseUrl)
      .post('/oauth/register')
      .send({ client_name: 'Scope client', redirect_uris: [REDIRECT_URI] })
      .expect(201);

    const [{ universalIdentifier }] = await global.testDataSource.query(
      `SELECT "universalIdentifier" FROM core."applicationRegistration" WHERE "oAuthClientId" = $1`,
      [body.client_id],
    );

    applicationUniversalIdentifiers.push(universalIdentifier);

    return { clientId: body.client_id as string, universalIdentifier };
  };

  const connect = async ({
    clientId,
    scope,
  }: {
    clientId: string;
    scope?: string;
  }) => {
    const codeVerifier = crypto.randomBytes(32).toString('hex');
    const { data } = await authorizeApp({
      input: {
        clientId,
        redirectUrl: REDIRECT_URI,
        codeChallenge: base64UrlEncode(
          crypto.createHash('sha256').update(codeVerifier).digest(),
        ),
        scope,
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    const { body } = await request(baseUrl)
      .post('/oauth/token')
      .send({
        grant_type: 'authorization_code',
        client_id: clientId,
        code: new URL(data.authorizeApp.redirectUrl).searchParams.get('code'),
        code_verifier: codeVerifier,
        redirect_uri: REDIRECT_URI,
      })
      .expect(200);

    return {
      clientId,
      accessToken: body.access_token as string,
      refreshToken: body.refresh_token as string,
      scope: body.scope as string,
    };
  };

  const connectNewClient = async (scope?: string) =>
    connect({ clientId: (await registerClient()).clientId, scope });

  const refresh = async ({
    clientId,
    refreshToken,
  }: {
    clientId: string;
    refreshToken: string;
  }) => {
    const { body } = await request(baseUrl)
      .post('/oauth/token')
      .send({
        grant_type: 'refresh_token',
        client_id: clientId,
        refresh_token: refreshToken,
      })
      .expect(200);

    return {
      accessToken: body.access_token as string,
      scope: body.scope as string,
    };
  };

  const introspectScope = async ({
    clientId,
    token,
    clientSecret,
  }: {
    clientId: string;
    token: string;
    clientSecret?: string;
  }) => {
    const { body } = await request(baseUrl)
      .post('/oauth/introspect')
      .send({ client_id: clientId, token, client_secret: clientSecret })
      .expect(200);

    expect(body.active).toBe(true);

    return body.scope as string;
  };

  const readCompanies = get('/rest/companies?limit=1');

  beforeEach(clearOAuthRateLimits);

  afterAll(async () => {
    for (const applicationUniversalIdentifier of applicationUniversalIdentifiers) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }
  });

  describe('on each surface', () => {
    let apiAccessToken: string;
    let profileAccessToken: string;

    beforeAll(async () => {
      await clearOAuthRateLimits();
      apiAccessToken = (await connectNewClient('api')).accessToken;
      profileAccessToken = (await connectNewClient('profile')).accessToken;
    });

    it.each(eachTestingContextFilter(SURFACES))(
      'refuses the profile scope on $title',
      async ({
        context: {
          send,
          resourceMetadataPath = '/.well-known/oauth-protected-resource',
        },
      }) => {
        const response = await send(profileAccessToken);

        expect(response.status).toBe(403);
        expect(response.headers['www-authenticate']).toBe(
          `Bearer error="insufficient_scope", resource_metadata="${baseUrl}${resourceMetadataPath}", scope="api"`,
        );
      },
    );

    it.each(eachTestingContextFilter(SURFACES))(
      'accepts the api scope on $title',
      async ({ context: { send, acceptedStatus } }) => {
        const response = await send(apiAccessToken);

        expect(response.status).toBe(acceptedStatus);
        expect(response.body.errors).toBeUndefined();
        expect(response.headers['www-authenticate']).toBeUndefined();
      },
    );

    it.each([
      ['profile', () => profileAccessToken],
      ['api', () => apiAccessToken],
    ])('lets the %s scope read who the member is', async (_, getToken) => {
      const { status, body, headers } =
        await get('/oauth/userinfo')(getToken());

      expect(status).toBe(200);
      expect(headers['cache-control']).toBe('no-store');
      expect(body).toEqual({
        sub: USER_DATA_SEED_IDS.JANE,
        given_name: 'Jane',
        family_name: 'Austen',
        email: 'jane.austen@apple.dev',
        locale: 'en',
      });
    });
  });

  it('keeps full access for an authorization without recorded scopes', async () => {
    const { clientId, accessToken, refreshToken } =
      await connectNewClient('profile');

    await global.testDataSource.query(
      `UPDATE core."applicationAuthorization" SET scopes = NULL
       WHERE "applicationId" = (
         SELECT a.id FROM core.application a
         JOIN core."applicationRegistration" r ON r.id = a."applicationRegistrationId"
         WHERE r."oAuthClientId" = $1
       )`,
      [clientId],
    );

    await readCompanies(accessToken).expect(200);

    const refreshed = await refresh({ clientId, refreshToken });

    expect(refreshed.scope).toBe(ALL_SCOPES);
    await readCompanies(refreshed.accessToken).expect(200);
  });

  it('keeps full access for a client that declares no scopes', async () => {
    const { clientId } = await registerClient();

    await global.testDataSource.query(
      `UPDATE core."applicationRegistration" SET "oAuthScopes" = '{}' WHERE "oAuthClientId" = $1`,
      [clientId],
    );

    const { accessToken, refreshToken, scope } = await connect({ clientId });

    expect(scope).toBe(ALL_SCOPES);
    expect(await introspectScope({ clientId, token: accessToken })).toBe(
      ALL_SCOPES,
    );
    expect((await refresh({ clientId, refreshToken })).scope).toBe(ALL_SCOPES);
    await readCompanies(accessToken).expect(200);
  });

  it('reports the granted scopes on refresh and introspection, without widening them', async () => {
    const { clientId, accessToken, refreshToken } =
      await connectNewClient('profile');

    expect(await introspectScope({ clientId, token: accessToken })).toBe(
      'profile',
    );
    expect(await introspectScope({ clientId, token: refreshToken })).toBe(
      'profile',
    );

    const refreshed = await refresh({ clientId, refreshToken });

    expect(refreshed.scope).toBe('profile');
    await readCompanies(refreshed.accessToken).expect(403);
  });

  it('applies the latest consent to tokens issued before it', async () => {
    const { clientId, accessToken } = await connectNewClient('api');

    await readCompanies(accessToken).expect(200);

    await connect({ clientId, scope: 'profile' });
    await readCompanies(accessToken).expect(403);

    await connect({ clientId, scope: 'api' });
    await readCompanies(accessToken).expect(200);
  });

  it('stops work queued for the member once the consent is narrowed to the profile', async () => {
    const { clientId } = await connectNewClient('api');

    const [{ id: applicationId }] = await global.testDataSource.query(
      `SELECT a.id FROM core.application a
       JOIN core."applicationRegistration" r ON r.id = a."applicationRegistrationId"
       WHERE r."oAuthClientId" = $1`,
      [clientId],
    );

    const resolveMember = () =>
      getAppProviderByClassName<UserWorkspaceAuthContextService>(
        'UserWorkspaceAuthContextService',
      ).resolve({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        applicationId,
      });

    await expect(resolveMember()).resolves.toBeDefined();

    await connect({ clientId, scope: 'profile' });

    await expect(resolveMember()).rejects.toThrow(
      'Application no longer has access',
    );
  });

  it('does not restrict client credentials tokens, which no member granted', async () => {
    const { clientId } = await connectNewClient('profile');
    const clientSecret = crypto.randomBytes(32).toString('hex');

    await global.testDataSource.query(
      `UPDATE core."applicationRegistration"
       SET "oAuthClientSecretHash" = $1, "oAuthScopes" = '{profile}'
       WHERE "oAuthClientId" = $2`,
      [await bcrypt.hash(clientSecret, 10), clientId],
    );

    const { body } = await request(baseUrl)
      .post('/oauth/token')
      .send({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
      })
      .expect(200);

    expect(body.scope).toBe('profile');
    expect(
      await introspectScope({
        clientId,
        clientSecret,
        token: body.access_token,
      }),
    ).toBe('profile');

    const response = await postGraphql(
      '/metadata',
      '{ currentWorkspace { id } }',
    )(body.access_token);

    expect(response.status).toBe(200);
    expect(response.headers['www-authenticate']).toBeUndefined();
  });

  it('answers userinfo with a 401 challenge without a valid token', async () => {
    const response = await get('/oauth/userinfo')('invalid');

    expect(response.status).toBe(401);
    expect(response.headers['www-authenticate']).toBe(
      `Bearer resource_metadata="${baseUrl}/.well-known/oauth-protected-resource", scope="api profile"`,
    );
  });

  it.each([
    ['an API key', API_KEY_ACCESS_TOKEN],
    ['a member session', APPLE_JANE_ADMIN_ACCESS_TOKEN],
  ])('refuses userinfo to %s', async (_, token) => {
    const response = await get('/oauth/userinfo')(token);

    expect(response.status).toBe(403);
    expect(response.headers['www-authenticate']).toBeUndefined();
  });

  it('keeps a refusal that no scope would lift a plain permission error', async () => {
    const { accessToken } = await connectNewClient('api');
    const response = await postGraphql(
      '/admin-panel',
      '{ getConfigVariablesGrouped { groups { name } } }',
    )(accessToken);

    expect(response.headers['www-authenticate']).toBeUndefined();
    expect(response.body.errors[0].extensions.code).toBe('FORBIDDEN');
  });
});
