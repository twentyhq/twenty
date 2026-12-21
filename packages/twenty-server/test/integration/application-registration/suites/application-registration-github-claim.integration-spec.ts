import crypto from 'crypto';

import gql from 'graphql-tag';
import { http, HttpResponse } from 'msw';
import request from 'supertest';
import { type DataSource } from 'typeorm';

import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { type JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';

import { buildAppleWorkspaceOrigin } from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
import { buildSignedInBrowserHeaders } from 'test/integration/metadata/suites/connection-provider/utils/build-signed-in-browser-headers.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { generateTransientTokenResponse } from 'test/integration/utils/generate-transient-token.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';

const CALLBACK_PATH = '/application-registration-claim/github/callback';
const PUBLISHER_ORG = 'publisher-org';
const PACKAGE_VERSION = '1.0.0';
const NAVIGATION_HEADERS = { 'Sec-Fetch-Mode': 'navigate' };

const provenanceAttestations = (repository: string) => ({
  attestations: [
    {
      predicateType: 'https://slsa.dev/provenance/v1',
      bundle: {
        dsseEnvelope: {
          payload: Buffer.from(
            JSON.stringify({
              predicate: {
                buildDefinition: {
                  externalParameters: { workflow: { repository } },
                },
              },
            }),
          ).toString('base64'),
        },
      },
    },
  ],
});

const insertClaimableRegistration = async (
  dataSource: DataSource,
  sourcePackage: string,
): Promise<string> => {
  const id = crypto.randomUUID();

  await dataSource.query(
    `INSERT INTO core."applicationRegistration"
      (id, "universalIdentifier", name, "oAuthClientId", "oAuthRedirectUris", "oAuthScopes",
       "sourceType", "sourcePackage", "latestAvailableVersion", "workspaceId")
     VALUES ($1, $2, $3, $4, '{}', '{}', 'npm', $5, $6, NULL)`,
    [
      id,
      crypto.randomUUID(),
      `claim-target-${id.slice(0, 8)}`,
      crypto.randomUUID(),
      sourcePackage,
      PACKAGE_VERSION,
    ],
  );

  return id;
};

const readOwnerWorkspaceId = async (
  dataSource: DataSource,
  registrationId: string,
): Promise<string | null> => {
  const [row] = await dataSource.query(
    'SELECT "workspaceId" FROM core."applicationRegistration" WHERE id = $1',
    [registrationId],
  );

  return row?.workspaceId ?? null;
};

describe('Application registration GitHub claim (integration)', () => {
  const httpMock = setupHttpMock();

  const baseUrl = `http://localhost:${APP_PORT}`;
  const appleWorkspaceHost = new URL(buildAppleWorkspaceOrigin()).host;
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = global.testDataSource;

    await updateConfigVariable({
      input: { key: 'APP_CLAIM_GITHUB_CLIENT_ID', value: 'test-client-id' },
    });
    await updateConfigVariable({
      input: {
        key: 'APP_CLAIM_GITHUB_CLIENT_SECRET',
        value: 'test-client-secret',
      },
    });
  });

  const stubPublisherIsOrgAdmin = (sourcePackage: string) => {
    const encodedName = sourcePackage.replace(/\//g, '%2F');

    httpMock.use(
      http.get(
        `https://registry.npmjs.org/-/npm/v1/attestations/${encodedName}@${PACKAGE_VERSION}`,
        () =>
          HttpResponse.json(
            provenanceAttestations(`https://github.com/${PUBLISHER_ORG}/app`),
          ),
      ),
      http.post('https://github.com/login/oauth/access_token', () =>
        HttpResponse.json({ access_token: 'github-token' }),
      ),
      http.get('https://api.github.com/user', () =>
        HttpResponse.json({ login: 'publisher-maintainer' }),
      ),
      http.get(
        `https://api.github.com/user/memberships/orgs/${PUBLISHER_ORG}`,
        () => HttpResponse.json({ state: 'active', role: 'admin' }),
      ),
    );
  };

  const requestClaimAuthorizationUrl = ({
    registrationId,
    token,
  }: {
    registrationId: string;
    token?: string;
  }) =>
    makeMetadataApiRequest(
      {
        query: gql`
          query GithubClaimAuthorizationUrl(
            $applicationRegistrationId: String!
          ) {
            githubClaimAuthorizationUrl(
              applicationRegistrationId: $applicationRegistrationId
            )
          }
        `,
        variables: { applicationRegistrationId: registrationId },
      },
      token,
    );

  const startClaim = async (registrationId: string) => {
    const response = await requestClaimAuthorizationUrl({ registrationId });

    expect(response.body.errors).toBeUndefined();

    const authorizationUrl = new URL(
      response.body.data.githubClaimAuthorizationUrl,
    );

    expect(authorizationUrl.origin).toBe('https://github.com');

    return authorizationUrl.searchParams.get('state') as string;
  };

  const buildBrowserHeaders = async (
    token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
  ): Promise<Record<string, string>> => {
    const { data } = await generateTransientTokenResponse({ token });

    return buildSignedInBrowserHeaders({
      transientToken: data.generateTransientToken.transientToken.token,
    });
  };

  const callback = ({
    query,
    headers,
  }: {
    query: Record<string, string>;
    headers: Record<string, string>;
  }) => request(baseUrl).get(CALLBACK_PATH).set(headers).query(query);

  it('claims the registration for the workspace that started the claim', async () => {
    const sourcePackage = `@${PUBLISHER_ORG}/happy-path`;
    const registrationId = await insertClaimableRegistration(
      dataSource,
      sourcePackage,
    );

    stubPublisherIsOrgAdmin(sourcePackage);

    const state = await startClaim(registrationId);
    const response = await callback({
      query: { code: 'github-code', state },
      headers: await buildBrowserHeaders(),
    });

    expect(response.status).toBe(302);
    expect(response.headers.location).not.toContain('claimErrorCode');
    await expect(
      readOwnerWorkspaceId(dataSource, registrationId),
    ).resolves.toBe(SEED_APPLE_WORKSPACE_ID);
  });

  it('leaves the registration unowned when GitHub denies the authorization', async () => {
    const sourcePackage = `@${PUBLISHER_ORG}/denied`;
    const registrationId = await insertClaimableRegistration(
      dataSource,
      sourcePackage,
    );

    stubPublisherIsOrgAdmin(sourcePackage);

    const state = await startClaim(registrationId);
    const response = await callback({
      query: { error: 'access_denied', state },
      headers: NAVIGATION_HEADERS,
    });

    expect(response.status).toBe(302);
    expect(response.headers.location).toContain(
      'claimErrorCode=GITHUB_AUTH_FAILED',
    );
    await expect(
      readOwnerWorkspaceId(dataSource, registrationId),
    ).resolves.toBeNull();
  });

  it('refuses to claim a registration that is already owned', async () => {
    const sourcePackage = `@${PUBLISHER_ORG}/already-owned`;
    const registrationId = await insertClaimableRegistration(
      dataSource,
      sourcePackage,
    );

    stubPublisherIsOrgAdmin(sourcePackage);

    const state = await startClaim(registrationId);

    const headers = await buildBrowserHeaders();

    await callback({ query: { code: 'github-code', state }, headers });

    const response = await callback({
      query: { code: 'github-code', state },
      headers,
    });

    expect(response.headers.location).toContain(
      'claimErrorCode=APPLICATION_REGISTRATION_ALREADY_OWNED',
    );
    await expect(
      readOwnerWorkspaceId(dataSource, registrationId),
    ).resolves.toBe(SEED_APPLE_WORKSPACE_ID);
  });

  it.each([
    {
      browser: 'without a session',
      getBrowserHeaders: async () => NAVIGATION_HEADERS,
    },
    {
      browser: 'signed in as another user',
      getBrowserHeaders: () =>
        buildBrowserHeaders(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    },
  ])(
    'leaves the registration unowned when GitHub returns to a browser $browser',
    async ({ getBrowserHeaders }) => {
      const sourcePackage = `@${PUBLISHER_ORG}/${crypto.randomUUID()}`;
      const registrationId = await insertClaimableRegistration(
        dataSource,
        sourcePackage,
      );

      stubPublisherIsOrgAdmin(sourcePackage);

      const state = await startClaim(registrationId);
      const response = await callback({
        query: { code: 'github-code', state },
        headers: { ...(await getBrowserHeaders()), Host: appleWorkspaceHost },
      });

      expect(response.status).toBe(302);
      expect(response.headers.location).toContain(
        'claimErrorCode=CLAIM_BROWSER_NOT_SIGNED_IN',
      );
      await expect(
        readOwnerWorkspaceId(dataSource, registrationId),
      ).resolves.toBeNull();
    },
  );

  it('sends a server host return without a session to the workspace host', async () => {
    const sourcePackage = `@${PUBLISHER_ORG}/workspace-host`;
    const registrationId = await insertClaimableRegistration(
      dataSource,
      sourcePackage,
    );

    stubPublisherIsOrgAdmin(sourcePackage);

    const state = await startClaim(registrationId);
    const response = await callback({
      query: { code: 'github-code', state },
      headers: {
        ...NAVIGATION_HEADERS,
        Host: new URL(
          getAppProviderByClassName<TwentyConfigService>(
            'TwentyConfigService',
          ).get('SERVER_URL'),
        ).host,
      },
    });
    const redirect = new URL(response.headers.location);

    expect(redirect.hostname).toBe(
      new URL(buildAppleWorkspaceOrigin()).hostname,
    );
    expect(redirect.pathname).toBe(CALLBACK_PATH);
    expect(Object.fromEntries(redirect.searchParams)).toEqual({
      code: 'github-code',
      state,
    });
    await expect(
      readOwnerWorkspaceId(dataSource, registrationId),
    ).resolves.toBeNull();
  });

  it('refuses to finish a claim for a workspace that no longer exists', async () => {
    const registrationId = await insertClaimableRegistration(
      dataSource,
      `@${PUBLISHER_ORG}/missing-workspace`,
    );

    const state = await getAppProviderByClassName<JwtWrapperService>(
      'JwtWrapperService',
    ).signAsyncOrThrow(
      {
        sub: registrationId,
        type: JwtTokenTypeEnum.APPLICATION_REGISTRATION_GITHUB_CLAIM_STATE,
        applicationRegistrationId: registrationId,
        workspaceId: crypto.randomUUID(),
        userId: USER_DATA_SEED_IDS.JANE,
      },
      { expiresIn: '15m' },
    );

    const response = await callback({
      query: { code: 'github-code', state },
      headers: await buildBrowserHeaders(),
    });

    expect(response.status).toBe(302);
    expect(
      new URL(response.headers.location).searchParams.get('errorMessage'),
    ).toContain('Workspace not found');
    await expect(
      readOwnerWorkspaceId(dataSource, registrationId),
    ).resolves.toBeNull();
  });

  it('refuses to start a claim without a user', async () => {
    const registrationId = await insertClaimableRegistration(
      dataSource,
      `@${PUBLISHER_ORG}/api-key`,
    );

    const response = await requestClaimAuthorizationUrl({
      registrationId,
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(response.body.errors).toEqual([
      expect.objectContaining({
        message: 'This endpoint is not available to this caller',
      }),
    ]);
  });
});
