import crypto from 'crypto';

import gql from 'graphql-tag';
import { http, HttpResponse } from 'msw';
import request, { type Response } from 'supertest';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import {
  GITHUB_CLAIM_BROWSER_NONCE_COOKIE_NAME,
  GITHUB_CLAIM_BROWSER_NONCE_SECURE_COOKIE_NAME,
} from 'src/engine/core-modules/application/application-registration/constants/github-claim-browser-nonce-cookie-name.constant';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { setupHttpMock } from 'test/integration/utils/http-mock.util';

const CALLBACK_PATH = '/application-registration-claim/github/callback';
const PUBLISHER_ORG = 'publisher-org';
const PACKAGE_VERSION = '1.0.0';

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

const readBrowserNonceSetCookie = (response: Response): string | undefined => {
  const cookies: string[] = [response.headers['set-cookie'] ?? []].flat();

  return cookies.find((cookie) =>
    [
      GITHUB_CLAIM_BROWSER_NONCE_COOKIE_NAME,
      GITHUB_CLAIM_BROWSER_NONCE_SECURE_COOKIE_NAME,
    ].some((name) => cookie.startsWith(`${name}=`)),
  );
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

  const startClaim = async (registrationId: string) => {
    const response = await makeMetadataApiRequest({
      query: gql`
        query GithubClaimAuthorizationUrl($applicationRegistrationId: String!) {
          githubClaimAuthorizationUrl(
            applicationRegistrationId: $applicationRegistrationId
          )
        }
      `,
      variables: { applicationRegistrationId: registrationId },
    });

    expect(response.body.errors).toBeUndefined();

    const authorizationUrl = new URL(
      response.body.data.githubClaimAuthorizationUrl,
    );

    expect(authorizationUrl.origin).toBe('https://github.com');

    const state = authorizationUrl.searchParams.get('state');
    const setCookie = readBrowserNonceSetCookie(response);

    assertIsDefinedOrThrow(state);
    assertIsDefinedOrThrow(setCookie);

    return { state, setCookie, browserCookie: setCookie.split(';')[0] };
  };

  const callback = ({
    query,
    browserCookie,
  }: {
    query: Record<string, string>;
    browserCookie?: string;
  }) =>
    request(baseUrl)
      .get(CALLBACK_PATH)
      .set('Cookie', browserCookie ?? '')
      .query(query);

  it('claims the registration for the workspace that started the claim', async () => {
    const sourcePackage = `@${PUBLISHER_ORG}/happy-path`;
    const registrationId = await insertClaimableRegistration(
      dataSource,
      sourcePackage,
    );

    stubPublisherIsOrgAdmin(sourcePackage);

    const { state, browserCookie } = await startClaim(registrationId);
    const response = await callback({
      query: { code: 'github-code', state },
      browserCookie,
    });

    expect(response.status).toBe(302);
    expect(response.headers.location).not.toContain('claimErrorCode');
    await expect(
      readOwnerWorkspaceId(dataSource, registrationId),
    ).resolves.toBe(SEED_APPLE_WORKSPACE_ID);
  });

  it('refuses to complete a claim in a browser that did not start it', async () => {
    const sourcePackage = `@${PUBLISHER_ORG}/other-browser`;
    const registrationId = await insertClaimableRegistration(
      dataSource,
      sourcePackage,
    );

    stubPublisherIsOrgAdmin(sourcePackage);

    const { state } = await startClaim(registrationId);
    const { browserCookie: otherBrowserCookie } =
      await startClaim(registrationId);

    for (const browserCookie of [undefined, otherBrowserCookie]) {
      const response = await callback({
        query: { code: 'github-code', state },
        browserCookie,
      });

      expect(response.status).toBe(302);
      expect(response.headers.location).toContain(
        'claimErrorCode=GITHUB_AUTH_FAILED',
      );
    }

    await expect(
      readOwnerWorkspaceId(dataSource, registrationId),
    ).resolves.toBeNull();
  });

  it('finishes a server host callback on the workspace subdomain, never on its custom domain', async () => {
    const sourcePackage = `@${PUBLISHER_ORG}/server-host`;
    const registrationId = await insertClaimableRegistration(
      dataSource,
      sourcePackage,
    );
    const customDomain = `claim-${crypto.randomUUID().slice(0, 8)}.example.com`;
    const serverHost = new URL(
      getAppProviderByClassName<TwentyConfigService>('TwentyConfigService').get(
        'SERVER_URL',
      ),
    ).host;

    stubPublisherIsOrgAdmin(sourcePackage);

    const [original] = await dataSource.query(
      'SELECT "customDomain", "isCustomDomainEnabled" FROM core.workspace WHERE id = $1',
      [SEED_APPLE_WORKSPACE_ID],
    );

    await dataSource.query(
      'UPDATE core.workspace SET "customDomain" = $1, "isCustomDomainEnabled" = true WHERE id = $2',
      [customDomain, SEED_APPLE_WORKSPACE_ID],
    );

    try {
      const { state, browserCookie } = await startClaim(registrationId);

      const bounce = await request(baseUrl)
        .get(CALLBACK_PATH)
        .set('Host', serverHost)
        .query({ code: 'github-code', state });

      expect(bounce.status).toBe(302);

      const workspaceCallbackUrl = new URL(bounce.headers.location);

      expect(workspaceCallbackUrl.hostname).not.toBe(customDomain);
      expect(workspaceCallbackUrl.host).not.toBe(serverHost);
      expect(workspaceCallbackUrl.pathname).toBe(CALLBACK_PATH);

      const response = await request(baseUrl)
        .get(`${workspaceCallbackUrl.pathname}${workspaceCallbackUrl.search}`)
        .set('Host', workspaceCallbackUrl.host)
        .set('Cookie', browserCookie);

      expect(response.status).toBe(302);
      expect(response.headers.location).not.toContain('claimErrorCode');
      await expect(
        readOwnerWorkspaceId(dataSource, registrationId),
      ).resolves.toBe(SEED_APPLE_WORKSPACE_ID);
    } finally {
      await dataSource.query(
        'UPDATE core.workspace SET "customDomain" = $1, "isCustomDomainEnabled" = $2 WHERE id = $3',
        [
          original.customDomain,
          original.isCustomDomainEnabled,
          SEED_APPLE_WORKSPACE_ID,
        ],
      );
    }
  });

  it.each([
    { authCookieSameSite: 'lax', expectedSameSite: 'Lax' },
    { authCookieSameSite: 'strict', expectedSameSite: 'Lax' },
    { authCookieSameSite: 'none', expectedSameSite: 'None' },
  ])(
    'issues a SameSite=$expectedSameSite nonce cookie when AUTH_COOKIE_SAME_SITE is $authCookieSameSite',
    async ({ authCookieSameSite, expectedSameSite }) => {
      const registrationId = await insertClaimableRegistration(
        dataSource,
        `@${PUBLISHER_ORG}/same-site-${authCookieSameSite}`,
      );

      await updateConfigVariable({
        input: { key: 'AUTH_COOKIE_SAME_SITE', value: authCookieSameSite },
      });

      try {
        const { setCookie } = await startClaim(registrationId);

        expect(setCookie.split('; ')).toContain(`SameSite=${expectedSameSite}`);
      } finally {
        await updateConfigVariable({
          input: { key: 'AUTH_COOKIE_SAME_SITE', value: 'lax' },
        });
      }
    },
  );

  it('leaves the registration unowned when GitHub denies the authorization', async () => {
    const sourcePackage = `@${PUBLISHER_ORG}/denied`;
    const registrationId = await insertClaimableRegistration(
      dataSource,
      sourcePackage,
    );

    stubPublisherIsOrgAdmin(sourcePackage);

    const { state, browserCookie } = await startClaim(registrationId);
    const response = await callback({
      query: { error: 'access_denied', state },
      browserCookie,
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

    const { state, browserCookie } = await startClaim(registrationId);

    await callback({ query: { code: 'github-code', state }, browserCookie });

    const response = await callback({
      query: { code: 'github-code', state },
      browserCookie,
    });

    expect(response.headers.location).toContain(
      'claimErrorCode=APPLICATION_REGISTRATION_ALREADY_OWNED',
    );
    await expect(
      readOwnerWorkspaceId(dataSource, registrationId),
    ).resolves.toBe(SEED_APPLE_WORKSPACE_ID);
  });
});
