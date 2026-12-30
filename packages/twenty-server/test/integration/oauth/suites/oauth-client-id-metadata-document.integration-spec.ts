import crypto from 'crypto';

import gql from 'graphql-tag';
import request from 'supertest';
import { findCurrentWorkspaceInstalledApplication } from 'test/integration/graphql/utils/find-current-workspace-installed-application.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { updateWorkspace } from 'test/integration/graphql/utils/update-workspace.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { base64UrlEncode } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { type BackfillOAuthApplicationLogosCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798548373000-backfill-oauth-application-logos.command';
import { MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-connect-listing-universal-identifiers.constant';
import { findMarketplaceConnectListing } from 'src/engine/core-modules/application/application-marketplace/utils/find-marketplace-connect-listing.util';
import { CLIENT_ID_METADATA_DOCUMENT_FETCH_RATE_LIMIT_MAX } from 'src/engine/core-modules/application/application-oauth/client-id-metadata-document/constants/client-id-metadata-document-fetch-rate-limit.constant';
import { type ClientIdMetadataDocumentService } from 'src/engine/core-modules/application/application-oauth/client-id-metadata-document/services/client-id-metadata-document.service';
import { type ClientIdMetadataDocument } from 'src/engine/core-modules/application/application-oauth/client-id-metadata-document/types/client-id-metadata-document.type';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const CODE_VERIFIER = 'integration-verifier';

// Shaped like the documents ChatGPT and Claude Code publish
const WEB_CLIENT_DOCUMENT: ClientIdMetadataDocument = {
  clientId: 'https://chatgpt.com/oauth/integration-test-client.json',
  clientName: 'ChatGPT',
  logoUri: 'https://persistent.oaistatic.com/sonic/misc/openai-logo.png',
  redirectUris: ['https://chatgpt.com/connector_platform_oauth_redirect'],
};
const NATIVE_CLIENT_DOCUMENT: ClientIdMetadataDocument = {
  clientId: 'https://claude.ai/oauth/integration-test-native-client',
  clientName: 'Claude Code',
  logoUri: null,
  redirectUris: ['http://localhost/callback', 'http://127.0.0.1/callback'],
};
const VERIFIED_CLIENT_DOCUMENT: ClientIdMetadataDocument = {
  clientId: 'https://chatgpt.com/oauth/client.json',
  clientName: 'ChatGPT',
  logoUri: null,
  redirectUris: ['https://chatgpt.com/connector_platform_oauth_redirect'],
};
const CLAUDE_DOCUMENT: ClientIdMetadataDocument = {
  clientId: 'https://claude.ai/oauth/mcp-oauth-client-metadata',
  clientName: 'Claude',
  logoUri: null,
  redirectUris: ['https://claude.ai/api/mcp/auth_callback'],
};
const CLAUDE_CODE_DOCUMENT: ClientIdMetadataDocument = {
  clientId: 'https://claude.ai/oauth/claude-code-client-metadata',
  clientName: 'Claude Code',
  logoUri: null,
  redirectUris: ['http://127.0.0.1/callback'],
};
const DOCUMENTS = [
  WEB_CLIENT_DOCUMENT,
  NATIVE_CLIENT_DOCUMENT,
  VERIFIED_CLIENT_DOCUMENT,
  CLAUDE_DOCUMENT,
  CLAUDE_CODE_DOCUMENT,
];
const VERIFIED_CLIENT_UNIVERSAL_IDENTIFIERS = [
  MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE,
  MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CHATGPT,
];
const DOCUMENT_CLIENT_IDS = DOCUMENTS.map(({ clientId }) => clientId);
const WEB_CLIENT_CALLBACK = WEB_CLIENT_DOCUMENT.redirectUris[0];

const authorizeAppMutation = gql`
  mutation AuthorizeApp(
    $clientId: String!
    $redirectUrl: String!
    $codeChallenge: String
    $resource: String
  ) {
    authorizeApp(
      clientId: $clientId
      redirectUrl: $redirectUrl
      codeChallenge: $codeChallenge
      resource: $resource
    ) {
      redirectUrl
    }
  }
`;

const findApplicationRegistrationByClientIdQuery = gql`
  query FindApplicationRegistrationByClientId($clientId: String!) {
    findApplicationRegistrationByClientId(clientId: $clientId) {
      name
      logoUrl
      oAuthScopes
    }
  }
`;

const findClientVerificationQuery = gql`
  query FindClientVerification($clientId: String!) {
    findApplicationRegistrationByClientId(clientId: $clientId) {
      name
      isVerified
      isClaimingVerifiedClientName
    }
  }
`;

const findManyApplicationsQuery = gql`
  query FindManyApplications {
    findManyApplications {
      name
      description
      logoUrl
      universalIdentifier
      applicationRegistration {
        id
      }
    }
  }
`;

describe('OAuth client ID metadata documents (integration)', () => {
  const baseUrl = `http://localhost:${APP_PORT}`;
  const codeChallenge = base64UrlEncode(
    crypto.createHash('sha256').update(CODE_VERIFIER).digest(),
  );

  let dataSource: DataSource;
  let clientIdMetadataDocumentService: ClientIdMetadataDocumentService;
  let findDocumentSpy: jest.SpyInstance;
  let isFetchDueSpy: jest.SpyInstance;

  const lookUp = (clientId: string) =>
    makeMetadataApiRequest(
      {
        query: findApplicationRegistrationByClientIdQuery,
        variables: { clientId },
      },
      null,
    );

  const requestAuthorization = ({
    clientId,
    redirectUrl,
    resource,
  }: {
    clientId: string;
    redirectUrl: string;
    resource?: string;
  }) =>
    makeMetadataApiRequest(
      {
        query: authorizeAppMutation,
        variables: { clientId, redirectUrl, codeChallenge, resource },
      },
      APPLE_JANE_ADMIN_ACCESS_TOKEN,
    );

  const findAuthorizationCode = (response: {
    body: { data: { authorizeApp: { redirectUrl: string } } };
  }) =>
    new URL(response.body.data.authorizeApp.redirectUrl).searchParams.get(
      'code',
    );

  const postToken = (body: Record<string, unknown>) =>
    request(baseUrl).post('/oauth/token').send(body);

  const countRegistrations = async (clientId: string): Promise<number> => {
    const [{ count }] = await dataSource.query(
      `SELECT COUNT(*)::int AS count FROM core."applicationRegistration" WHERE "oAuthClientId" = $1`,
      [clientId],
    );

    return count;
  };

  const authorizeAndExchange = async ({
    clientId,
    redirectUris,
  }: Pick<ClientIdMetadataDocument, 'clientId' | 'redirectUris'>) => {
    const authorization = await requestAuthorization({
      clientId,
      redirectUrl: redirectUris[0],
    });

    expect(authorization.body.errors).toBeUndefined();

    const exchangeResponse = await postToken({
      grant_type: 'authorization_code',
      code: findAuthorizationCode(authorization),
      client_id: clientId,
      code_verifier: CODE_VERIFIER,
      redirect_uri: redirectUris[0],
    });

    expect(exchangeResponse.status).toBe(200);

    return exchangeResponse.body;
  };

  const findApplications = async () => {
    const response = await makeMetadataApiRequest(
      { query: findManyApplicationsQuery },
      APPLE_JANE_ADMIN_ACCESS_TOKEN,
    );

    expect(response.body.errors).toBeUndefined();

    return response.body.data.findManyApplications;
  };

  const stubDocuments = () => {
    findDocumentSpy = jest
      .spyOn(clientIdMetadataDocumentService, 'findDocument')
      .mockImplementation(
        async (clientId) =>
          DOCUMENTS.find((document) => document.clientId === clientId) ?? null,
      );
    isFetchDueSpy = jest
      .spyOn(clientIdMetadataDocumentService, 'isFetchDue')
      .mockResolvedValue(false);
  };

  const restoreDocuments = () => {
    findDocumentSpy.mockRestore();
    isFetchDueSpy.mockRestore();
  };

  beforeAll(() => {
    dataSource = global.testDataSource;
    clientIdMetadataDocumentService =
      getAppProviderByClassName<ClientIdMetadataDocumentService>(
        'ClientIdMetadataDocumentService',
      );
  });

  beforeEach(clearOAuthRateLimits);

  afterAll(async () => {
    jest.restoreAllMocks();
    await clearOAuthRateLimits();

    await dataSource.query(
      `DELETE FROM core."application" application
       USING core."applicationRegistration" registration
       WHERE registration.id = application."applicationRegistrationId"
         AND registration."oAuthClientId" = ANY($1)`,
      [DOCUMENT_CLIENT_IDS],
    );
    await dataSource.query(
      `DELETE FROM core."application" application
       USING core."applicationRegistration" registration
       WHERE registration.id = application."applicationRegistrationId"
         AND registration."universalIdentifier" = ANY($1)`,
      [VERIFIED_CLIENT_UNIVERSAL_IDENTIFIERS],
    );
    await dataSource.query(
      `DELETE FROM core."applicationRegistration" WHERE "oAuthClientId" = ANY($1) OR "universalIdentifier" = ANY($2)`,
      [DOCUMENT_CLIENT_IDS, VERIFIED_CLIENT_UNIVERSAL_IDENTIFIERS],
    );
    await dataSource.query(
      `DELETE FROM core."appToken" WHERE context->>'clientId' = ANY($1)`,
      [DOCUMENT_CLIENT_IDS],
    );
  });

  describe('Document clients', () => {
    beforeEach(stubDocuments);

    afterEach(restoreDocuments);

    it('should advertise support', async () => {
      const response = await request(baseUrl)
        .get('/.well-known/oauth-authorization-server')
        .expect(200);

      expect(response.body.client_id_metadata_document_supported).toBe(true);
    });

    it('should describe the client on the consent screen without registering it', async () => {
      const response = await lookUp(NATIVE_CLIENT_DOCUMENT.clientId);

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.findApplicationRegistrationByClientId).toEqual({
        name: 'Claude Code',
        logoUrl: null,
        oAuthScopes: expect.arrayContaining(['api', 'profile']),
      });
      expect(await countRegistrations(NATIVE_CLIENT_DOCUMENT.clientId)).toBe(0);
    });

    it('should verify a client only when its document URL is on the verified list', async () => {
      const lookUpVerification = async (clientId: string) => {
        const response = await makeMetadataApiRequest(
          { query: findClientVerificationQuery, variables: { clientId } },
          null,
        );

        return response.body.data.findApplicationRegistrationByClientId;
      };

      expect(
        await lookUpVerification(VERIFIED_CLIENT_DOCUMENT.clientId),
      ).toEqual({
        name: 'ChatGPT',
        isVerified: true,
        isClaimingVerifiedClientName: false,
      });
      expect(await lookUpVerification(WEB_CLIENT_DOCUMENT.clientId)).toEqual({
        name: 'ChatGPT',
        isVerified: false,
        isClaimingVerifiedClientName: true,
      });
    });

    it('should authorize, exchange and refresh with the document URL as client id', async () => {
      const firstAuthorization = await requestAuthorization({
        clientId: WEB_CLIENT_DOCUMENT.clientId,
        redirectUrl: WEB_CLIENT_CALLBACK,
      });
      const secondAuthorization = await requestAuthorization({
        clientId: WEB_CLIENT_DOCUMENT.clientId,
        redirectUrl: WEB_CLIENT_CALLBACK,
      });

      expect(secondAuthorization.body.errors).toBeUndefined();
      expect(await countRegistrations(WEB_CLIENT_DOCUMENT.clientId)).toBe(1);

      const exchangeResponse = await postToken({
        grant_type: 'authorization_code',
        code: findAuthorizationCode(firstAuthorization),
        client_id: WEB_CLIENT_DOCUMENT.clientId,
        code_verifier: CODE_VERIFIER,
        redirect_uri: WEB_CLIENT_CALLBACK,
      });

      expect(exchangeResponse.status).toBe(200);

      const refreshResponse = await postToken({
        grant_type: 'refresh_token',
        refresh_token: exchangeResponse.body.refresh_token,
        client_id: WEB_CLIENT_DOCUMENT.clientId,
      });

      expect(refreshResponse.status).toBe(200);
    });

    it('should give the documents of one store card a single registration and application with its identity', async () => {
      for (const document of [CLAUDE_DOCUMENT, CLAUDE_CODE_DOCUMENT]) {
        const tokens = await authorizeAndExchange(document);

        const refreshResponse = await postToken({
          grant_type: 'refresh_token',
          refresh_token: tokens.refresh_token,
          client_id: document.clientId,
        });

        expect(refreshResponse.status).toBe(200);
        expect(await countRegistrations(document.clientId)).toBe(0);
      }

      const claudeApplications = (await findApplications()).filter(
        ({ universalIdentifier }: { universalIdentifier: string }) =>
          universalIdentifier ===
          MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE,
      );

      expect(claudeApplications).toEqual([
        {
          name: 'Claude',
          description: findMarketplaceConnectListing(
            MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE,
          )?.description,
          logoUrl: expect.stringMatching(
            /\/images\/oauth-clients\/claude\.webp$/,
          ),
          universalIdentifier:
            MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE,
          applicationRegistration: { id: expect.any(String) },
        },
      ]);
    });

    it('should keep a verified document client on the registration it already had for its URL', async () => {
      const [legacyRegistration] = await dataSource.query(
        `INSERT INTO core."applicationRegistration"
           ("universalIdentifier", name, "oAuthClientId", "oAuthRedirectUris", "oAuthScopes", "sourceType")
         VALUES (gen_random_uuid(), 'ChatGPT', $1, $2, $3, 'oauth-only')
         RETURNING id`,
        [
          VERIFIED_CLIENT_DOCUMENT.clientId,
          VERIFIED_CLIENT_DOCUMENT.redirectUris,
          ['api', 'profile'],
        ],
      );

      const tokens = await authorizeAndExchange(VERIFIED_CLIENT_DOCUMENT);

      const refreshResponse = await postToken({
        grant_type: 'refresh_token',
        refresh_token: tokens.refresh_token,
        client_id: VERIFIED_CLIENT_DOCUMENT.clientId,
      });

      expect(refreshResponse.status).toBe(200);

      const [legacyApplication] = await dataSource.query(
        `SELECT id FROM core."application" WHERE "applicationRegistrationId" = $1`,
        [legacyRegistration.id],
      );

      expect(
        await findCurrentWorkspaceInstalledApplication({
          applicationId: legacyApplication.id,
          gqlFields: 'name logoUrl',
          token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        }),
      ).toEqual({
        id: legacyApplication.id,
        name: 'ChatGPT',
        logoUrl: expect.stringMatching(
          /\/images\/oauth-clients\/chatgpt\.webp$/,
        ),
      });

      const [{ count }] = await dataSource.query(
        `SELECT COUNT(*)::int AS count FROM core."applicationRegistration" WHERE "universalIdentifier" = $1`,
        [MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CHATGPT],
      );

      expect(count).toBe(0);
    });

    it('should show an unverified document client as itself, with the logo of the host it redirects to', async () => {
      await authorizeAndExchange(WEB_CLIENT_DOCUMENT);

      const [registration] = await dataSource.query(
        `SELECT id, "universalIdentifier" FROM core."applicationRegistration" WHERE "oAuthClientId" = $1`,
        [WEB_CLIENT_DOCUMENT.clientId],
      );

      expect(
        (await findApplications()).find(
          ({
            applicationRegistration,
          }: {
            applicationRegistration: { id: string } | null;
          }) => applicationRegistration?.id === registration.id,
        ),
      ).toEqual({
        name: 'ChatGPT',
        description: 'OAuth application registered as "ChatGPT"',
        logoUrl: expect.stringMatching(
          /\/images\/oauth-clients\/chatgpt\.webp$/,
        ),
        universalIdentifier: registration.universalIdentifier,
        applicationRegistration: { id: registration.id },
      });
    });

    it('should save the logo of an application created without one, on backfill or on the next sign-in', async () => {
      await authorizeAndExchange(WEB_CLIENT_DOCUMENT);

      const findLogo = async () => {
        const [application] = await dataSource.query(
          `SELECT application.logo FROM core."application" application
           JOIN core."applicationRegistration" registration ON registration.id = application."applicationRegistrationId"
           WHERE registration."oAuthClientId" = $1`,
          [WEB_CLIENT_DOCUMENT.clientId],
        );

        return application.logo;
      };
      const setLogo = (logo: string | null) =>
        dataSource.query(
          `UPDATE core."application" application SET logo = $2
           FROM core."applicationRegistration" registration
           WHERE registration.id = application."applicationRegistrationId" AND registration."oAuthClientId" = $1`,
          [WEB_CLIENT_DOCUMENT.clientId, logo],
        );
      const runBackfill = (options: { dryRun?: boolean } = {}) =>
        getAppProviderByClassName<BackfillOAuthApplicationLogosCommand>(
          'BackfillOAuthApplicationLogosCommand',
        ).run([], {
          ...options,
          workspaceId: new Set([SEED_APPLE_WORKSPACE_ID]),
        });
      const savedLogo = await findLogo();

      expect(savedLogo).toBe('/images/oauth-clients/chatgpt.webp');

      await setLogo(null);
      await runBackfill({ dryRun: true });
      expect(await findLogo()).toBeNull();

      await runBackfill();
      expect(await findLogo()).toBe(savedLogo);

      await setLogo('/images/oauth-clients/zapier.webp');
      await authorizeAndExchange(WEB_CLIENT_DOCUMENT);
      expect(await findLogo()).toBe(savedLogo);
    });

    it('should reject a callback the document does not list, without registering the client', async () => {
      const response = await requestAuthorization({
        clientId: NATIVE_CLIENT_DOCUMENT.clientId,
        redirectUrl: 'https://claude.ai/another_callback',
      });

      expect(response.body.errors?.[0]?.message).toContain(
        'redirectUrl mismatch',
      );
      expect(await countRegistrations(NATIVE_CLIENT_DOCUMENT.clientId)).toBe(0);
    });

    it('should refuse a resource this server does not serve, without registering the client', async () => {
      const response = await requestAuthorization({
        clientId: NATIVE_CLIENT_DOCUMENT.clientId,
        redirectUrl: 'http://localhost:53124/callback',
        resource: 'https://mcp.attacker.example.com/mcp',
      });

      expect(response.body.errors?.[0]?.message).toContain('Unknown resource');
      expect(await countRegistrations(NATIVE_CLIENT_DOCUMENT.clientId)).toBe(0);
    });

    it('should accept any port on a loopback callback the document lists', async () => {
      const response = await requestAuthorization({
        clientId: NATIVE_CLIENT_DOCUMENT.clientId,
        redirectUrl: 'http://localhost:53124/callback',
      });

      expect(response.body.errors).toBeUndefined();
      expect(findAuthorizationCode(response)).toEqual(expect.any(String));
    });

    it('should still revoke a refresh token while the document is withdrawn', async () => {
      const authorization = await requestAuthorization({
        clientId: WEB_CLIENT_DOCUMENT.clientId,
        redirectUrl: WEB_CLIENT_CALLBACK,
      });
      const exchangeResponse = await postToken({
        grant_type: 'authorization_code',
        code: findAuthorizationCode(authorization),
        client_id: WEB_CLIENT_DOCUMENT.clientId,
        code_verifier: CODE_VERIFIER,
        redirect_uri: WEB_CLIENT_CALLBACK,
      }).expect(200);
      const refreshToken = exchangeResponse.body.refresh_token;

      findDocumentSpy.mockResolvedValue(null);

      await request(baseUrl)
        .post('/oauth/revoke')
        .send({ token: refreshToken, client_id: WEB_CLIENT_DOCUMENT.clientId })
        .expect(200);

      findDocumentSpy.mockImplementation(
        async (clientId) =>
          DOCUMENTS.find((document) => document.clientId === clientId) ?? null,
      );

      const refreshResponse = await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: WEB_CLIENT_DOCUMENT.clientId,
      }).expect(400);

      expect(refreshResponse.body.error).toBe('invalid_grant');
    });

    it('should stop accepting the client once its document is withdrawn', async () => {
      await requestAuthorization({
        clientId: WEB_CLIENT_DOCUMENT.clientId,
        redirectUrl: WEB_CLIENT_CALLBACK,
      });

      findDocumentSpy.mockResolvedValue(null);

      const response = await requestAuthorization({
        clientId: WEB_CLIENT_DOCUMENT.clientId,
        redirectUrl: WEB_CLIENT_CALLBACK,
      });

      expect(response.body.errors?.[0]?.message).toContain('Client not found');
    });
  });

  describe('Restricted to clients installed by an admin', () => {
    beforeEach(async () => {
      stubDocuments();
      await updateWorkspace({ data: { isOAuthClientInstallRestricted: true } });
    });

    afterEach(async () => {
      restoreDocuments();
      await updateWorkspace({
        data: { isOAuthClientInstallRestricted: false },
      });
    });

    it('should register a requested client and show admins whether it is verified', async () => {
      await dataSource.query(
        `DELETE FROM core."application" WHERE "universalIdentifier" = $1`,
        [MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE],
      );

      for (const { clientId } of [CLAUDE_DOCUMENT, NATIVE_CLIENT_DOCUMENT]) {
        const response = await makeMetadataApiRequest(
          {
            query: gql`
              mutation RequestOAuthClientInstall($clientId: String!) {
                requestOAuthClientInstall(clientId: $clientId)
              }
            `,
            variables: { clientId },
          },
          APPLE_JONY_MEMBER_ACCESS_TOKEN,
        );

        expect(response.body.data.requestOAuthClientInstall).toBe('PENDING');
      }

      const response = await makeMetadataApiRequest({
        query: gql`
          query PendingOAuthClientInstallRequests {
            pendingOAuthClientInstallRequests {
              applicationRegistration {
                name
                isVerified
              }
            }
          }
        `,
      });

      expect(response.body.data.pendingOAuthClientInstallRequests).toEqual([
        { applicationRegistration: { name: 'Claude', isVerified: true } },
        { applicationRegistration: { name: 'Claude Code', isVerified: false } },
      ]);
    });
  });

  describe('Fetch allowance', () => {
    const buildUnreachableDocumentUrl = () =>
      `https://10.255.255.1/${crypto.randomUUID()}`;

    const exhaustFetchAllowance = async (): Promise<string> => {
      const cachedDocumentUrl = buildUnreachableDocumentUrl();

      for (
        let lookup = 0;
        lookup < CLIENT_ID_METADATA_DOCUMENT_FETCH_RATE_LIMIT_MAX;
        lookup++
      ) {
        const response = await lookUp(
          lookup === 0 ? cachedDocumentUrl : buildUnreachableDocumentUrl(),
        );

        expect(response.body.errors).toBeUndefined();
        expect(
          response.body.data.findApplicationRegistrationByClientId,
        ).toBeNull();
      }

      return cachedDocumentUrl;
    };

    it('should rate limit the lookups that fetch a document, not the cached ones', async () => {
      const cachedDocumentUrl = await exhaustFetchAllowance();

      const throttledResponse = await lookUp(buildUnreachableDocumentUrl());

      expect(throttledResponse.body.errors?.[0]?.extensions?.subCode).toBe(
        'LIMIT_REACHED',
      );

      const cachedResponse = await lookUp(cachedDocumentUrl);

      expect(cachedResponse.body.errors).toBeUndefined();
    });

    it('should spend the same allowance on the authorize, token, revoke and introspect endpoints', async () => {
      await exhaustFetchAllowance();

      const throttledAuthorization = await requestAuthorization({
        clientId: buildUnreachableDocumentUrl(),
        redirectUrl: WEB_CLIENT_CALLBACK,
      });

      expect(throttledAuthorization.body.errors?.[0]?.extensions?.subCode).toBe(
        'LIMIT_REACHED',
      );

      const throttledResponses = await Promise.all([
        postToken({
          grant_type: 'refresh_token',
          refresh_token: 'not-a-refresh-token',
          client_id: buildUnreachableDocumentUrl(),
        }),
        request(baseUrl).post('/oauth/revoke').send({
          token: 'not-a-token',
          client_id: buildUnreachableDocumentUrl(),
        }),
        request(baseUrl).post('/oauth/introspect').send({
          token: 'not-a-token',
          client_id: buildUnreachableDocumentUrl(),
        }),
      ]);

      for (const throttledResponse of throttledResponses) {
        expect(throttledResponse.status).toBe(429);
        expect(throttledResponse.body.error).toBe('rate_limit_exceeded');
      }
    });
  });
});
