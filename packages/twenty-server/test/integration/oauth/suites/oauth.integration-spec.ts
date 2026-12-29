import crypto from 'crypto';

import bcrypt from 'bcrypt';
import gql from 'graphql-tag';
import request from 'supertest';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { assertIsDefinedOrThrow, base64UrlEncode } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';
import { type DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';

const TEST_WORKSPACE_ID = SEED_APPLE_WORKSPACE_ID;
const TEST_USER_ID = USER_DATA_SEED_IDS.JANE;
const APPLE_WORKSPACE_ORIGIN = 'http://apple.localhost:3001';
const BARE_FRONTEND_ORIGIN = 'http://localhost:3001';

type TestRegistration = {
  id: string;
  universalIdentifier: string;
  name: string;
  oAuthClientId: string;
  oAuthRedirectUris: string[];
  oAuthScopes: string[];
};

type TestApplication = {
  id: string;
};

const insertRegistration = async (
  ds: DataSource,
  params: {
    name: string;
    clientSecretHash: string | null;
    redirectUris: string[];
    scopes: string[];
    sourceType?: ApplicationRegistrationSourceType;
  },
): Promise<TestRegistration> => {
  const id = crypto.randomUUID();
  const universalIdentifier = crypto.randomUUID();
  const oAuthClientId = crypto.randomUUID();

  await ds.query(
    `INSERT INTO core."applicationRegistration"
      (id, "universalIdentifier", name, "oAuthClientId", "oAuthClientSecretHash", "oAuthRedirectUris", "oAuthScopes", "workspaceId", "sourceType")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      universalIdentifier,
      params.name,
      oAuthClientId,
      params.clientSecretHash,
      params.redirectUris,
      params.scopes,
      TEST_WORKSPACE_ID,
      params.sourceType ?? ApplicationRegistrationSourceType.LOCAL,
    ],
  );

  return {
    id,
    universalIdentifier,
    name: params.name,
    oAuthClientId,
    oAuthRedirectUris: params.redirectUris,
    oAuthScopes: params.scopes,
  };
};

const insertApplication = async (
  ds: DataSource,
  params: {
    universalIdentifier: string;
    name: string;
    workspaceId: string;
    applicationRegistrationId: string;
  },
): Promise<TestApplication> => {
  const id = crypto.randomUUID();

  await ds.query(
    `INSERT INTO core."application"
      (id, "universalIdentifier", name, "workspaceId", "applicationRegistrationId", "sourceType", "sourcePath", "canBeUninstalled")
     VALUES ($1, $2, $3, $4, $5, 'local', '', true)`,
    [
      id,
      params.universalIdentifier,
      params.name,
      params.workspaceId,
      params.applicationRegistrationId,
    ],
  );

  return { id };
};

const insertAppToken = async (
  ds: DataSource,
  params: {
    value: string;
    type: AppTokenType;
    userId: string;
    workspaceId: string;
    expiresAt: Date;
    context?: Record<string, string>;
  },
): Promise<string> => {
  const rows = await ds.query(
    `INSERT INTO core."appToken"
      (value, type, "userId", "workspaceId", "expiresAt", context)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      params.value,
      params.type,
      params.userId,
      params.workspaceId,
      params.expiresAt,
      params.context ? JSON.stringify(params.context) : null,
    ],
  );

  return rows[0].id;
};

describe('OAuth (integration)', () => {
  const baseUrl = `http://localhost:${APP_PORT}`;

  let ds: DataSource;

  let testRegistration: TestRegistration;
  let testClientSecret: string;
  let testApplication: TestApplication;

  let publicRegistration: TestRegistration;

  let autoInstallRegistration: TestRegistration;
  let autoInstallClientSecret: string;

  const createdEntityIds: {
    registrations: string[];
    tokens: string[];
    applications: string[];
  } = { registrations: [], tokens: [], applications: [] };

  beforeEach(clearOAuthRateLimits);

  beforeAll(async () => {
    ds = global.testDataSource;

    testClientSecret = crypto.randomBytes(32).toString('hex');
    const clientSecretHash = await bcrypt.hash(testClientSecret, 10);

    testRegistration = await insertRegistration(ds, {
      name: 'OAuth Integration Test App',
      clientSecretHash,
      redirectUris: ['https://example.com/callback'],
      scopes: ['read', 'write'],
    });
    createdEntityIds.registrations.push(testRegistration.id);

    testApplication = await insertApplication(ds, {
      universalIdentifier: testRegistration.universalIdentifier,
      name: testRegistration.name,
      workspaceId: TEST_WORKSPACE_ID,
      applicationRegistrationId: testRegistration.id,
    });

    publicRegistration = await insertRegistration(ds, {
      name: 'OAuth Public PKCE Test App',
      clientSecretHash: null,
      redirectUris: ['https://example.com/callback'],
      scopes: ['read', 'write'],
    });
    createdEntityIds.registrations.push(publicRegistration.id);

    const publicApplication = await insertApplication(ds, {
      universalIdentifier: publicRegistration.universalIdentifier,
      name: publicRegistration.name,
      workspaceId: TEST_WORKSPACE_ID,
      applicationRegistrationId: publicRegistration.id,
    });
    createdEntityIds.applications.push(publicApplication.id);

    autoInstallClientSecret = crypto.randomBytes(32).toString('hex');
    const autoInstallSecretHash = await bcrypt.hash(
      autoInstallClientSecret,
      10,
    );

    autoInstallRegistration = await insertRegistration(ds, {
      name: 'OAuth Auto-Install Test App',
      clientSecretHash: autoInstallSecretHash,
      redirectUris: ['https://example.com/callback'],
      scopes: ['api'],
      sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
    });
    createdEntityIds.registrations.push(autoInstallRegistration.id);
  });

  afterAll(async () => {
    if (createdEntityIds.tokens.length > 0) {
      const placeholders = createdEntityIds.tokens
        .map((_, i) => `$${i + 1}`)
        .join(', ');

      await ds.query(
        `DELETE FROM core."appToken" WHERE id IN (${placeholders})`,
        createdEntityIds.tokens,
      );
    }

    if (createdEntityIds.applications.length > 0) {
      const placeholders = createdEntityIds.applications
        .map((_, i) => `$${i + 1}`)
        .join(', ');

      await ds.query(
        `DELETE FROM core."application" WHERE id IN (${placeholders})`,
        createdEntityIds.applications,
      );
    }

    if (testApplication) {
      await ds.query(`DELETE FROM core."application" WHERE id = $1`, [
        testApplication.id,
      ]);
    }

    if (createdEntityIds.registrations.length > 0) {
      const placeholders = createdEntityIds.registrations
        .map((_, i) => `$${i + 1}`)
        .join(', ');

      await ds.query(
        `DELETE FROM core."applicationRegistration" WHERE id IN (${placeholders})`,
        createdEntityIds.registrations,
      );
    }
  });

  const postToken = (body: Record<string, string>) =>
    request(baseUrl).post('/oauth/token').send(body);

  describe('Discovery endpoint', () => {
    it('should return OAuth authorization server metadata', async () => {
      const res = await request(baseUrl)
        .get('/.well-known/oauth-authorization-server')
        .expect(200);

      expect(res.body.token_endpoint).toContain('/oauth/token');
      expect(res.body.revocation_endpoint).toContain('/oauth/revoke');
      expect(res.body.introspection_endpoint).toContain('/oauth/introspect');
      expect(res.body.userinfo_endpoint).toContain('/oauth/userinfo');
      expect(res.body.grant_types_supported).toEqual(
        expect.arrayContaining([
          'authorization_code',
          'client_credentials',
          'refresh_token',
        ]),
      );
      expect(res.body.code_challenge_methods_supported).toContain('S256');
      expect(res.body.scopes_supported).toBeDefined();
      expect(res.body.response_types_supported).toContain('code');
    });

    it('should promise `iss` and serve the authorization endpoint on the issuer, without a query', async () => {
      const res = await request(baseUrl)
        .get('/.well-known/oauth-authorization-server')
        .expect(200);

      expect(res.body.authorization_endpoint).toBe(
        `${res.body.issuer}/oauth/authorize`,
      );
      expect(res.body.authorization_response_iss_parameter_supported).toBe(
        true,
      );
    });
  });

  describe('Authorization entry point (/oauth/authorize)', () => {
    const getServerUrl = () =>
      getAppProviderByClassName<TwentyConfigService>('TwentyConfigService').get(
        'SERVER_URL',
      );

    const enterAuthorization = ({
      host,
      query,
    }: {
      host: string;
      query: Record<string, string>;
    }) =>
      request(baseUrl)
        .get('/oauth/authorize')
        .set('Host', host)
        .query(query)
        .expect(302);

    it('should send the client to its consent page with the query and the issuer it entered on', async () => {
      const response = await enterAuthorization({
        host: new URL(APPLE_WORKSPACE_ORIGIN).host,
        query: {
          client_id: 'client-1',
          redirect_uri: 'https://client.example.com/callback',
          state: 'state-1',
          resource: `${APPLE_WORKSPACE_ORIGIN}/mcp`,
        },
      });

      const location = new URL(response.headers.location);

      expect(`${location.origin}${location.pathname}`).toBe(
        `${APPLE_WORKSPACE_ORIGIN}/authorize`,
      );
      expect(Object.fromEntries(location.searchParams)).toEqual({
        client_id: 'client-1',
        redirect_uri: 'https://client.example.com/callback',
        state: 'state-1',
        resource: `${APPLE_WORKSPACE_ORIGIN}/mcp`,
        iss: APPLE_WORKSPACE_ORIGIN,
      });
      expect(response.headers['cache-control']).toBe('no-store');
    });

    it('should replace an `iss` the client sent with the host it entered on', async () => {
      const response = await enterAuthorization({
        host: new URL(APPLE_WORKSPACE_ORIGIN).host,
        query: { client_id: 'client-1', iss: 'https://attacker.example.com' },
      });

      expect(
        new URL(response.headers.location).searchParams.getAll('iss'),
      ).toEqual([APPLE_WORKSPACE_ORIGIN]);
    });

    it('should send the API host to the frontend consent page, naming the API host as issuer', async () => {
      const serverUrl = new URL(getServerUrl());
      const response = await enterAuthorization({
        host: serverUrl.host,
        query: { client_id: 'client-1' },
      });

      const location = new URL(response.headers.location);

      expect(location.origin).toBe(
        getAppProviderByClassName<DomainServerConfigService>(
          'DomainServerConfigService',
        ).getBaseUrl().origin,
      );
      expect(location.pathname).toBe('/authorize');
      expect(location.searchParams.get('iss')).toBe(serverUrl.origin);
    });
  });

  describe('Authorization endpoint (authorizeApp)', () => {
    const authorizeAppMutation = gql`
      mutation AuthorizeApp(
        $clientId: String!
        $redirectUrl: String!
        $state: String
        $issuer: String
        $resource: String
      ) {
        authorizeApp(
          clientId: $clientId
          redirectUrl: $redirectUrl
          state: $state
          issuer: $issuer
          resource: $resource
        ) {
          redirectUrl
        }
      }
    `;

    it('should return an `iss` matching the advertised issuer alongside code and state', async () => {
      const state = 'integration-state-123';

      const response = await makeMetadataApiRequest({
        query: authorizeAppMutation,
        variables: {
          clientId: testRegistration.oAuthClientId,
          redirectUrl: testRegistration.oAuthRedirectUris[0],
          state,
        },
      });

      expect(response.body.errors).toBeUndefined();

      const callbackUrl = new URL(response.body.data.authorizeApp.redirectUrl);
      const code = callbackUrl.searchParams.get('code');

      const metadata = await request(baseUrl)
        .get('/.well-known/oauth-authorization-server')
        .expect(200);

      expect(`${callbackUrl.origin}${callbackUrl.pathname}`).toBe(
        testRegistration.oAuthRedirectUris[0],
      );
      expect(code).toMatch(/^[0-9a-f]+$/);
      expect(callbackUrl.searchParams.get('iss')).toBe(metadata.body.issuer);
      expect(callbackUrl.searchParams.get('state')).toBe(state);

      assertIsDefinedOrThrow(code);

      const [issuedToken] = await ds.query(
        `SELECT id FROM core."appToken" WHERE value = $1`,
        [crypto.createHash('sha256').update(code).digest('hex')],
      );

      createdEntityIds.tokens.push(issuedToken.id);
    });

    it.each([APPLE_WORKSPACE_ORIGIN, BARE_FRONTEND_ORIGIN])(
      'should return the issuer the client entered on (%s) after the consent page moved to another host',
      async (entryOrigin) => {
        const metadata = await request(baseUrl)
          .get('/.well-known/oauth-authorization-server')
          .set('Host', new URL(entryOrigin).host)
          .expect(200);

        const entry = await request(baseUrl)
          .get(new URL(metadata.body.authorization_endpoint).pathname)
          .set('Host', new URL(entryOrigin).host)
          .query({ client_id: testRegistration.oAuthClientId })
          .expect(302);

        const consentPageIssuer = new URL(
          entry.headers.location,
        ).searchParams.get('iss');

        assertIsDefinedOrThrow(consentPageIssuer);

        // makeMetadataApiRequest reaches another host than the one the client entered on, like a custom-domain redirect
        const response = await makeMetadataApiRequest({
          query: authorizeAppMutation,
          variables: {
            clientId: testRegistration.oAuthClientId,
            redirectUrl: testRegistration.oAuthRedirectUris[0],
            issuer: consentPageIssuer,
          },
        });

        expect(response.body.errors).toBeUndefined();

        const callbackUrl = new URL(
          response.body.data.authorizeApp.redirectUrl,
        );
        const code = callbackUrl.searchParams.get('code');

        assertIsDefinedOrThrow(code);

        const [issuedToken] = await ds.query(
          `SELECT id FROM core."appToken" WHERE value = $1`,
          [crypto.createHash('sha256').update(code).digest('hex')],
        );

        createdEntityIds.tokens.push(issuedToken.id);

        expect(callbackUrl.searchParams.get('iss')).toBe(metadata.body.issuer);
      },
    );

    it('should refuse to name an issuer this server does not publish', async () => {
      const countAuthorizationCodes = async () =>
        Number(
          (
            await ds.query(
              `SELECT count(*) FROM core."appToken" WHERE type = $1`,
              [AppTokenType.AuthorizationCode],
            )
          )[0].count,
        );
      const authorizationCodesBefore = await countAuthorizationCodes();

      const response = await makeMetadataApiRequest({
        query: authorizeAppMutation,
        variables: {
          clientId: testRegistration.oAuthClientId,
          redirectUrl: testRegistration.oAuthRedirectUris[0],
          issuer: 'https://attacker.example.com',
        },
      });

      expect(response.body.data).toBeNull();
      expect(response.body.errors?.[0]?.message).toContain('Unknown issuer');
      expect(await countAuthorizationCodes()).toBe(authorizationCodesBefore);
    });

    describe('resource indicator', () => {
      const authorizeForResource = (resource: string) =>
        makeMetadataApiRequest({
          query: authorizeAppMutation,
          variables: {
            clientId: testRegistration.oAuthClientId,
            redirectUrl: testRegistration.oAuthRedirectUris[0],
            resource,
          },
        });

      const exchangeCodeForResource = ({
        code,
        resource,
      }: {
        code: string;
        resource: string;
      }) =>
        postToken({
          grant_type: 'authorization_code',
          code,
          client_id: testRegistration.oAuthClientId,
          client_secret: testClientSecret,
          redirect_uri: testRegistration.oAuthRedirectUris[0],
          resource,
        });

      const authorizeForOwnMcpServer = async (): Promise<string> => {
        const response = await authorizeForResource(`${baseUrl}/mcp`);

        expect(response.body.errors).toBeUndefined();

        const code = new URL(
          response.body.data.authorizeApp.redirectUrl,
        ).searchParams.get('code');

        assertIsDefinedOrThrow(code);

        const [issuedToken] = await ds.query(
          `SELECT id FROM core."appToken" WHERE value = $1`,
          [crypto.createHash('sha256').update(code).digest('hex')],
        );

        createdEntityIds.tokens.push(issuedToken.id);

        return code;
      };

      it('should refuse to authorize a client for a resource this server does not serve', async () => {
        const response = await authorizeForResource(
          'https://mcp.attacker.example.com/mcp',
        );

        expect(response.body.data).toBeNull();
        expect(response.body.errors?.[0]?.message).toContain(
          'Unknown resource',
        );
      });

      it('should exchange a code for the resource it was authorized for', async () => {
        const code = await authorizeForOwnMcpServer();

        await exchangeCodeForResource({
          code,
          resource: `${baseUrl}/mcp`,
        }).expect(200);
      });

      it('should refuse to exchange a code for another resource than it was authorized for', async () => {
        const code = await authorizeForOwnMcpServer();

        const response = await exchangeCodeForResource({
          code,
          resource: baseUrl,
        }).expect(400);

        expect(response.body.error).toBe('invalid_target');
      });
    });
  });

  describe('Client verification on the consent lookup', () => {
    const findApplicationRegistrationByClientIdQuery = gql`
      query FindApplicationRegistrationByClientId($clientId: String!) {
        findApplicationRegistrationByClientId(clientId: $clientId) {
          name
          logoUrl
          isVerified
          isClaimingVerifiedClientName
        }
      }
    `;

    const lookUp = async (clientId: string) => {
      const response = await makeMetadataApiRequest(
        {
          query: findApplicationRegistrationByClientIdQuery,
          variables: { clientId },
        },
        null,
      );

      expect(response.body.errors).toBeUndefined();

      return response.body.data.findApplicationRegistrationByClientId;
    };

    it('should verify the Twenty CLI', async () => {
      const metadata = await request(baseUrl)
        .get('/.well-known/oauth-authorization-server')
        .expect(200);

      expect(await lookUp(metadata.body.cli_client_id)).toEqual({
        name: 'Twenty CLI',
        logoUrl: '/images/oauth-clients/twenty-cli.svg',
        isVerified: true,
        isClaimingVerifiedClientName: false,
      });
    });

    it('should flag a self-registered client that calls itself the Twenty CLI', async () => {
      const registration = await request(baseUrl)
        .post('/oauth/register')
        .send({
          client_name: 'Twenty CLI',
          redirect_uris: ['https://cli.example.com/callback'],
        })
        .expect(201);

      const [createdRegistration] = await ds.query(
        `SELECT id FROM core."applicationRegistration" WHERE "oAuthClientId" = $1`,
        [registration.body.client_id],
      );

      createdEntityIds.registrations.push(createdRegistration.id);

      expect(await lookUp(registration.body.client_id)).toEqual({
        name: 'Twenty CLI',
        logoUrl: null,
        isVerified: false,
        isClaimingVerifiedClientName: true,
      });
    });

    it('should neither verify nor flag any other client', async () => {
      expect(await lookUp(testRegistration.oAuthClientId)).toEqual({
        name: testRegistration.name,
        logoUrl: null,
        isVerified: false,
        isClaimingVerifiedClientName: false,
      });
    });
  });

  describe('Token endpoint validation', () => {
    it('should return 400 for unsupported grant_type', async () => {
      const res = await postToken({
        grant_type: 'password',
        client_id: testRegistration.oAuthClientId,
      }).expect(400);

      expect(res.body.error).toBe('unsupported_grant_type');
    });

    it('should return 401 for invalid client_id', async () => {
      const res = await postToken({
        grant_type: 'client_credentials',
        client_id: 'non-existent-client',
        client_secret: testClientSecret,
      }).expect(401);

      expect(res.body.error).toBe('invalid_client');
    });

    it('should return 401 for invalid client_secret', async () => {
      const res = await postToken({
        grant_type: 'client_credentials',
        client_id: testRegistration.oAuthClientId,
        client_secret: 'wrong-secret',
      }).expect(401);

      expect(res.body.error).toBe('invalid_client');
    });

    it('should include Cache-Control: no-store header on responses', async () => {
      const res = await postToken({
        grant_type: 'client_credentials',
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(200);

      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.headers['pragma']).toBe('no-cache');
    });

    it('should return 400 when grant_type is missing', async () => {
      await postToken({
        client_id: testRegistration.oAuthClientId,
      }).expect(400);
    });
  });

  describe('Client credentials grant', () => {
    it('should issue an access token for valid credentials', async () => {
      const res = await postToken({
        grant_type: 'client_credentials',
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(200);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.token_type).toBe('Bearer');
      expect(res.body.expires_in).toBeGreaterThan(0);
      expect(res.body.scope).toBe('read write');
      expect(res.body.refresh_token).toBeUndefined();
    });
  });

  describe('Authorization code grant', () => {
    const createAuthorizationCode = async (
      clientId: string,
      redirectUri = 'https://example.com/callback',
    ): Promise<string> => {
      const code = crypto.randomBytes(42).toString('hex');
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      const tokenId = await insertAppToken(ds, {
        value: hashedCode,
        type: AppTokenType.AuthorizationCode,
        userId: TEST_USER_ID,
        workspaceId: TEST_WORKSPACE_ID,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        context: { redirectUri, clientId },
      });

      createdEntityIds.tokens.push(tokenId);

      return code;
    };

    it('should exchange a valid authorization code for tokens', async () => {
      const code = await createAuthorizationCode(
        testRegistration.oAuthClientId,
      );

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.refresh_token).toBeDefined();
      expect(res.body.token_type).toBe('Bearer');
      expect(res.body.expires_in).toBeGreaterThan(0);
    });

    it('should reject a reused authorization code', async () => {
      const code = await createAuthorizationCode(
        testRegistration.oAuthClientId,
      );

      await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
    });

    it('should reject an expired authorization code', async () => {
      const code = crypto.randomBytes(42).toString('hex');
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      const tokenId = await insertAppToken(ds, {
        value: hashedCode,
        type: AppTokenType.AuthorizationCode,
        userId: TEST_USER_ID,
        workspaceId: TEST_WORKSPACE_ID,
        expiresAt: new Date(Date.now() - 1000),
        context: { clientId: testRegistration.oAuthClientId },
      });

      createdEntityIds.tokens.push(tokenId);

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
    });

    it('should reject when redirect_uri does not match', async () => {
      const code = await createAuthorizationCode(
        testRegistration.oAuthClientId,
      );

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://evil.com/callback',
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
    });

    it('should reject when auth code was issued to a different client', async () => {
      const code = await createAuthorizationCode(
        autoInstallRegistration.oAuthClientId,
      );

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
      expect(res.body.error_description).toContain('not issued to this client');
    });

    it('should require either client_secret or code_verifier', async () => {
      const code = await createAuthorizationCode(
        publicRegistration.oAuthClientId,
      );

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: publicRegistration.oAuthClientId,
        redirect_uri: 'https://example.com/callback',
      }).expect(400);

      expect(res.body.error).toBe('invalid_request');
    });
  });

  describe('Authorization code grant with PKCE', () => {
    const createAuthCodeWithPkce = async (
      clientId: string,
    ): Promise<{
      code: string;
      codeVerifier: string;
    }> => {
      const codeVerifier = crypto.randomBytes(32).toString('hex');
      const codeChallenge = base64UrlEncode(
        crypto.createHash('sha256').update(codeVerifier).digest(),
      );

      const code = crypto.randomBytes(42).toString('hex');
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      const codeTokenId = await insertAppToken(ds, {
        value: hashedCode,
        type: AppTokenType.AuthorizationCode,
        userId: TEST_USER_ID,
        workspaceId: TEST_WORKSPACE_ID,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        context: {
          redirectUri: 'https://example.com/callback',
          clientId,
          codeChallenge,
        },
      });

      createdEntityIds.tokens.push(codeTokenId);

      return { code, codeVerifier };
    };

    it('should exchange code with valid PKCE verifier', async () => {
      const { code, codeVerifier } = await createAuthCodeWithPkce(
        publicRegistration.oAuthClientId,
      );

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: publicRegistration.oAuthClientId,
        code_verifier: codeVerifier,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.refresh_token).toBeDefined();
      expect(res.body.token_type).toBe('Bearer');
    });

    it('should reject code with wrong PKCE verifier', async () => {
      const { code } = await createAuthCodeWithPkce(
        publicRegistration.oAuthClientId,
      );

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: publicRegistration.oAuthClientId,
        code_verifier: 'wrong-verifier',
        redirect_uri: 'https://example.com/callback',
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
    });

    it('should require code_verifier when PKCE was used in authorization', async () => {
      const { code } = await createAuthCodeWithPkce(
        publicRegistration.oAuthClientId,
      );

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: publicRegistration.oAuthClientId,
        redirect_uri: 'https://example.com/callback',
      }).expect(400);

      expect(res.body.error).toBe('invalid_request');
      expect(res.body.error_description).toContain('code_verifier is required');
    });

    it('should reject a confidential client that presents only PKCE and no client_secret', async () => {
      const { code, codeVerifier } = await createAuthCodeWithPkce(
        testRegistration.oAuthClientId,
      );

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        code_verifier: codeVerifier,
        redirect_uri: 'https://example.com/callback',
      }).expect(401);

      expect(res.body.error).toBe('invalid_client');
    });
  });

  describe('OAuth auto-install', () => {
    const createAutoInstallAuthCode = async (): Promise<string> => {
      const code = crypto.randomBytes(42).toString('hex');
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      const tokenId = await insertAppToken(ds, {
        value: hashedCode,
        type: AppTokenType.AuthorizationCode,
        userId: TEST_USER_ID,
        workspaceId: TEST_WORKSPACE_ID,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        context: {
          redirectUri: 'https://example.com/callback',
          clientId: autoInstallRegistration.oAuthClientId,
        },
      });

      createdEntityIds.tokens.push(tokenId);

      return code;
    };

    it('should create the application of an OAuth-only client during authorization code exchange', async () => {
      const code = await createAutoInstallAuthCode();

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: autoInstallRegistration.oAuthClientId,
        client_secret: autoInstallClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.refresh_token).toBeDefined();
      expect(res.body.token_type).toBe('Bearer');
      expect(res.body.scope).toBe('api');

      const rows = await ds.query(
        `SELECT id, name, description, "sourcePath", "universalIdentifier"
         FROM core."application"
         WHERE "applicationRegistrationId" = $1
           AND "workspaceId" = $2`,
        [autoInstallRegistration.id, TEST_WORKSPACE_ID],
      );

      expect(rows).toHaveLength(1);

      const autoCreatedApp = rows[0];

      expect(autoCreatedApp.name).toBe('OAuth Auto-Install Test App');
      expect(autoCreatedApp.sourcePath).toBe('oauth-install');
      expect(autoCreatedApp.universalIdentifier).toBe(
        autoInstallRegistration.universalIdentifier,
      );

      createdEntityIds.applications.push(autoCreatedApp.id);
    });

    it('should reuse existing application on subsequent authorization code exchanges', async () => {
      const code = await createAutoInstallAuthCode();

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: autoInstallRegistration.oAuthClientId,
        client_secret: autoInstallClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      expect(res.body.access_token).toBeDefined();

      const rows = await ds.query(
        `SELECT id FROM core."application"
         WHERE "applicationRegistrationId" = $1
           AND "workspaceId" = $2`,
        [autoInstallRegistration.id, TEST_WORKSPACE_ID],
      );

      expect(rows).toHaveLength(1);
    });

    it('should fail client credentials when app is not installed in any workspace', async () => {
      const noInstallSecret = crypto.randomBytes(32).toString('hex');
      const noInstallHash = await bcrypt.hash(noInstallSecret, 10);

      const noInstallRegistration = await insertRegistration(ds, {
        name: 'No Install Test App',
        clientSecretHash: noInstallHash,
        redirectUris: [],
        scopes: ['api'],
      });

      createdEntityIds.registrations.push(noInstallRegistration.id);

      const res = await postToken({
        grant_type: 'client_credentials',
        client_id: noInstallRegistration.oAuthClientId,
        client_secret: noInstallSecret,
      }).expect(400);

      expect(res.body.error).toBe('server_error');
      expect(res.body.error_description).toContain(
        'No workspace installation found',
      );
    });
  });

  describe('Refresh token grant', () => {
    const createRefreshTokenAuthCode = async (
      clientId: string,
    ): Promise<string> => {
      const code = crypto.randomBytes(42).toString('hex');
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      const tokenId = await insertAppToken(ds, {
        value: hashedCode,
        type: AppTokenType.AuthorizationCode,
        userId: TEST_USER_ID,
        workspaceId: TEST_WORKSPACE_ID,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        context: {
          redirectUri: 'https://example.com/callback',
          clientId,
        },
      });

      createdEntityIds.tokens.push(tokenId);

      return code;
    };

    it('should issue new tokens from a valid refresh token', async () => {
      const code = await createRefreshTokenAuthCode(
        testRegistration.oAuthClientId,
      );

      const authCodeRes = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      const refreshToken = authCodeRes.body.refresh_token;

      expect(refreshToken).toBeDefined();

      const res = await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(200);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.refresh_token).toBeDefined();
      expect(res.body.token_type).toBe('Bearer');
      expect(res.body.expires_in).toBeGreaterThan(0);
    });

    it('should reject refresh token presented by a different client', async () => {
      const code = await createRefreshTokenAuthCode(
        testRegistration.oAuthClientId,
      );

      const authCodeRes = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      const refreshToken = authCodeRes.body.refresh_token;

      const res = await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: autoInstallRegistration.oAuthClientId,
        client_secret: autoInstallClientSecret,
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
      expect(res.body.error_description).toContain('not issued to this client');
    });

    it('should reject an invalid refresh token', async () => {
      const res = await postToken({
        grant_type: 'refresh_token',
        refresh_token: 'invalid-refresh-token',
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
    });
  });

  describe('Authorization code replay detection', () => {
    it('should return specific error when a used code is replayed', async () => {
      const code = crypto.randomBytes(42).toString('hex');
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      const tokenId = await insertAppToken(ds, {
        value: hashedCode,
        type: AppTokenType.AuthorizationCode,
        userId: TEST_USER_ID,
        workspaceId: TEST_WORKSPACE_ID,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        context: {
          redirectUri: 'https://example.com/callback',
          clientId: testRegistration.oAuthClientId,
        },
      });

      createdEntityIds.tokens.push(tokenId);

      await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
      expect(res.body.error_description).toContain('already been used');
    });
  });

  describe('Token revocation endpoint', () => {
    it('should return 200 for valid token revocation', async () => {
      const code = crypto.randomBytes(42).toString('hex');
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      const tokenId = await insertAppToken(ds, {
        value: hashedCode,
        type: AppTokenType.AuthorizationCode,
        userId: TEST_USER_ID,
        workspaceId: TEST_WORKSPACE_ID,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        context: {
          redirectUri: 'https://example.com/callback',
          clientId: testRegistration.oAuthClientId,
        },
      });

      createdEntityIds.tokens.push(tokenId);

      const tokenRes = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      await request(baseUrl)
        .post('/oauth/revoke')
        .send({
          token: tokenRes.body.refresh_token,
          client_id: testRegistration.oAuthClientId,
          client_secret: testClientSecret,
        })
        .expect(200);
    });

    it('should return 200 for invalid token (per RFC 7009)', async () => {
      await request(baseUrl)
        .post('/oauth/revoke')
        .send({
          token: 'completely-invalid-token',
          client_id: testRegistration.oAuthClientId,
          client_secret: testClientSecret,
        })
        .expect(200);
    });
  });

  describe('Token introspection endpoint', () => {
    it('should return active=true for a valid access token', async () => {
      const res = await postToken({
        grant_type: 'client_credentials',
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(200);

      const introspectRes = await request(baseUrl)
        .post('/oauth/introspect')
        .send({
          token: res.body.access_token,
          client_id: testRegistration.oAuthClientId,
          client_secret: testClientSecret,
        })
        .expect(200);

      expect(introspectRes.body.active).toBe(true);
      expect(introspectRes.body.client_id).toBe(testRegistration.oAuthClientId);
      expect(introspectRes.body.token_type).toBe('Bearer');
    });

    it('should return active=false for an invalid token', async () => {
      const res = await request(baseUrl)
        .post('/oauth/introspect')
        .send({
          token: 'invalid-token',
          client_id: testRegistration.oAuthClientId,
          client_secret: testClientSecret,
        })
        .expect(200);

      expect(res.body.active).toBe(false);
    });

    it('should require client_id', async () => {
      await request(baseUrl)
        .post('/oauth/introspect')
        .send({ token: 'some-token' })
        .expect(401);
    });
  });

  describe('Per-user authorizations', () => {
    const exchangeForTokens = async ({
      scope = 'api',
      userId = TEST_USER_ID,
    }: { scope?: string; userId?: string } = {}): Promise<{
      accessToken: string;
      refreshToken: string;
    }> => {
      const code = crypto.randomBytes(42).toString('hex');
      const hashedCode = crypto.createHash('sha256').update(code).digest('hex');

      const tokenId = await insertAppToken(ds, {
        value: hashedCode,
        type: AppTokenType.AuthorizationCode,
        userId,
        workspaceId: TEST_WORKSPACE_ID,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        context: {
          redirectUri: 'https://example.com/callback',
          clientId: testRegistration.oAuthClientId,
          scope,
        },
      });

      createdEntityIds.tokens.push(tokenId);

      const res = await postToken({
        grant_type: 'authorization_code',
        code,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
        redirect_uri: 'https://example.com/callback',
      }).expect(200);

      return {
        accessToken: res.body.access_token,
        refreshToken: res.body.refresh_token,
      };
    };

    const findAuthorization = async () => {
      const [authorization] = await ds.query(
        `SELECT "scopes", "lastAuthorizedAt", "revokedAt"
         FROM core."applicationAuthorization"
         WHERE "userId" = $1 AND "applicationId" = $2`,
        [TEST_USER_ID, testApplication.id],
      );

      return authorization;
    };

    const deleteAuthorization = () =>
      ds.query(
        `DELETE FROM core."applicationAuthorization"
         WHERE "userId" = $1 AND "applicationId" = $2`,
        [TEST_USER_ID, testApplication.id],
      );

    const waitForNextSecond = () =>
      new Promise((resolve) => setTimeout(resolve, 1100));

    const revokeRefreshToken = (refreshToken: string) =>
      request(baseUrl)
        .post('/oauth/revoke')
        .send({
          token: refreshToken,
          client_id: testRegistration.oAuthClientId,
          client_secret: testClientSecret,
        })
        .expect(200);

    // 'read' alone, so the assertion fails if the declared scope is used instead of the granted one.
    it('should record the authorization with the scopes the user granted', async () => {
      await exchangeForTokens({ scope: 'read' });

      const authorization = await findAuthorization();

      expect(authorization).toBeDefined();
      expect(authorization.scopes).toEqual(['read']);
      expect(authorization.revokedAt).toBeNull();
    });

    it('should stop the refresh token being redeemed once the authorization is revoked', async () => {
      const { refreshToken } = await exchangeForTokens();

      await revokeRefreshToken(refreshToken);

      expect((await findAuthorization()).revokedAt).not.toBeNull();

      const res = await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
    });

    it('should let the user authorize again after revoking, without reviving the revoked refresh token', async () => {
      const { refreshToken: revokedRefreshToken } = await exchangeForTokens();

      await revokeRefreshToken(revokedRefreshToken);
      await waitForNextSecond();

      const { refreshToken } = await exchangeForTokens();

      expect((await findAuthorization()).revokedAt).toBeNull();

      await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(200);

      const revokedRefresh = await postToken({
        grant_type: 'refresh_token',
        refresh_token: revokedRefreshToken,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(400);

      expect(revokedRefresh.body.error).toBe('invalid_grant');
    });

    it('should keep an earlier refresh token working when the user authorizes again without revoking', async () => {
      const { refreshToken: earlierRefreshToken } = await exchangeForTokens();
      const earlierAuthorization = await findAuthorization();

      await waitForNextSecond();

      const { refreshToken } = await exchangeForTokens({ scope: 'read' });

      const authorization = await findAuthorization();

      expect(authorization.scopes).toEqual(['read']);
      expect(authorization.lastAuthorizedAt).toEqual(
        earlierAuthorization.lastAuthorizedAt,
      );

      for (const token of [earlierRefreshToken, refreshToken]) {
        await postToken({
          grant_type: 'refresh_token',
          refresh_token: token,
          client_id: testRegistration.oAuthClientId,
          client_secret: testClientSecret,
        }).expect(200);
      }
    });

    // Deleting the row recreates the state of tokens minted before this table existed.
    it('should backfill a refresh token that predates the authorization record without inventing a consent', async () => {
      const { refreshToken } = await exchangeForTokens({ scope: 'read write' });

      await deleteAuthorization();

      await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(200);

      const authorization = await findAuthorization();

      expect(authorization).toBeDefined();
      expect(authorization.scopes).toBeNull();
      expect(authorization.lastAuthorizedAt).toBeNull();
      expect(authorization.revokedAt).toBeNull();
    });

    it('should keep a refresh token predating the authorization record revoked', async () => {
      const { refreshToken } = await exchangeForTokens();

      await deleteAuthorization();

      await revokeRefreshToken(refreshToken);

      const res = await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
    });

    const LIST_AUTHORIZATIONS_OPERATION = {
      query: gql`
        query CurrentUserApplicationAuthorizations {
          currentUserApplicationAuthorizations {
            id
            applicationId
            applicationName
            scopes
          }
        }
      `,
    };

    const revokeAuthorizationOperation = (
      applicationAuthorizationId: string,
    ) => ({
      query: gql`
        mutation RevokeApplicationAuthorization(
          $applicationAuthorizationId: UUID!
        ) {
          revokeApplicationAuthorization(
            applicationAuthorizationId: $applicationAuthorizationId
          )
        }
      `,
      variables: { applicationAuthorizationId },
    });

    const findListedAuthorization = async (
      token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
    ) => {
      const res = await makeMetadataApiRequest(
        LIST_AUTHORIZATIONS_OPERATION,
        token,
      );

      expect(res.body.errors).toBeUndefined();

      return res.body.data.currentUserApplicationAuthorizations.find(
        (authorization: { applicationId: string }) =>
          authorization.applicationId === testApplication.id,
      );
    };

    const revokeListedAuthorization = (
      applicationAuthorizationId: string,
      token: string,
    ) =>
      makeMetadataApiRequest(
        revokeAuthorizationOperation(applicationAuthorizationId),
        token,
      );

    it('should list the authorization to the user who granted it', async () => {
      await exchangeForTokens({ scope: 'read' });

      const authorization = await findListedAuthorization();

      expect(authorization).toBeDefined();
      expect(authorization.applicationName).toBe(testRegistration.name);
      expect(authorization.scopes).toEqual(['read']);
    });

    it('should stop the refresh token being redeemed when revoked from the list', async () => {
      const { refreshToken } = await exchangeForTokens();

      const { id } = await findListedAuthorization();

      const revokeResponse = await revokeListedAuthorization(
        id,
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

      expect(revokeResponse.body.errors).toBeUndefined();
      expect(revokeResponse.body.data.revokeApplicationAuthorization).toBe(
        true,
      );

      const res = await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(400);

      expect(res.body.error).toBe('invalid_grant');
      expect(await findListedAuthorization()).toBeUndefined();
    });

    it('should stop the access token being accepted when revoked from the list', async () => {
      const { accessToken } = await exchangeForTokens();

      const requestWithAccessToken = () =>
        request(baseUrl)
          .get('/rest/people?limit=1')
          .set('Authorization', `Bearer ${accessToken}`);

      const introspectAccessToken = () =>
        request(baseUrl).post('/oauth/introspect').send({
          token: accessToken,
          client_id: testRegistration.oAuthClientId,
          client_secret: testClientSecret,
        });

      // The test application has no role, so an accepted token is forbidden rather than served
      const forbidden = await requestWithAccessToken().expect(403);

      expect(forbidden.headers['www-authenticate']).toBeUndefined();
      expect((await introspectAccessToken()).body.active).toBe(true);

      const { id } = await findListedAuthorization();

      await revokeListedAuthorization(id, APPLE_JANE_ADMIN_ACCESS_TOKEN);

      await requestWithAccessToken().expect(401);
      expect((await introspectAccessToken()).body.active).toBe(false);
    });

    it('should report a repeated revocation as a no-op', async () => {
      await exchangeForTokens();

      const { id } = await findListedAuthorization();

      const firstRevoke = await revokeListedAuthorization(
        id,
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

      expect(firstRevoke.body.data.revokeApplicationAuthorization).toBe(true);

      const secondRevoke = await revokeListedAuthorization(
        id,
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

      expect(secondRevoke.body.data.revokeApplicationAuthorization).toBe(false);
    });

    const LIST_WORKSPACE_AUTHORIZATIONS_OPERATION = {
      query: gql`
        query WorkspaceApplicationAuthorizations {
          workspaceApplicationAuthorizations {
            id
            applicationId
            userId
            marketplaceAppUniversalIdentifier
          }
        }
      `,
    };

    const revokeWorkspaceAuthorizationOperation = (
      applicationAuthorizationId: string,
    ) => ({
      query: gql`
        mutation RevokeWorkspaceApplicationAuthorization(
          $applicationAuthorizationId: UUID!
        ) {
          revokeWorkspaceApplicationAuthorization(
            applicationAuthorizationId: $applicationAuthorizationId
          )
        }
      `,
      variables: { applicationAuthorizationId },
    });

    const OTHER_MEMBER_USER_ID = USER_DATA_SEED_IDS.JONY;

    const findOtherMemberAuthorization = async () => {
      const response = await makeMetadataApiRequest(
        LIST_WORKSPACE_AUTHORIZATIONS_OPERATION,
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

      expect(response.body.errors).toBeUndefined();

      return response.body.data.workspaceApplicationAuthorizations.find(
        (authorization: { applicationId: string; userId: string }) =>
          authorization.applicationId === testApplication.id &&
          authorization.userId === OTHER_MEMBER_USER_ID,
      );
    };

    afterEach(() =>
      ds.query(
        `DELETE FROM core."applicationAuthorization"
         WHERE "userId" = $1 AND "applicationId" = $2`,
        [OTHER_MEMBER_USER_ID, testApplication.id],
      ),
    );

    it('should list another member authorization to a user who manages applications', async () => {
      await exchangeForTokens({ userId: OTHER_MEMBER_USER_ID });

      expect(await findOtherMemberAuthorization()).toEqual({
        id: expect.any(String),
        applicationId: testApplication.id,
        userId: OTHER_MEMBER_USER_ID,
        marketplaceAppUniversalIdentifier: null,
      });
      expect(await findListedAuthorization()).toBeUndefined();
    });

    it('should list only the requested application when filtered', async () => {
      await exchangeForTokens({ userId: OTHER_MEMBER_USER_ID });

      const filtered = await makeMetadataApiRequest(
        {
          query: gql`
            query WorkspaceApplicationAuthorizations($applicationId: UUID) {
              workspaceApplicationAuthorizations(
                applicationId: $applicationId
              ) {
                applicationId
                userId
              }
            }
          `,
          variables: { applicationId: testApplication.id },
        },
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

      expect(filtered.body.errors).toBeUndefined();
      expect(filtered.body.data.workspaceApplicationAuthorizations).toEqual([
        { applicationId: testApplication.id, userId: OTHER_MEMBER_USER_ID },
      ]);
    });

    it('should count the active authorizations of each application', async () => {
      const countConnectedMembers = async () => {
        const response = await makeMetadataApiRequest(
          {
            query: gql`
              query WorkspaceApplicationConnectedMemberCounts {
                workspaceApplicationConnectedMemberCounts {
                  applicationId
                  connectedMemberCount
                }
              }
            `,
          },
          APPLE_JANE_ADMIN_ACCESS_TOKEN,
        );

        expect(response.body.errors).toBeUndefined();

        return response.body.data.workspaceApplicationConnectedMemberCounts.find(
          ({ applicationId }: { applicationId: string }) =>
            applicationId === testApplication.id,
        )?.connectedMemberCount;
      };

      await exchangeForTokens({ userId: OTHER_MEMBER_USER_ID });
      await exchangeForTokens();

      expect(await countConnectedMembers()).toBe(2);

      const { id } = await findOtherMemberAuthorization();

      await makeMetadataApiRequest(
        revokeWorkspaceAuthorizationOperation(id),
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

      expect(await countConnectedMembers()).toBe(1);
    });

    it('should let a user who manages applications revoke another member authorization', async () => {
      const { refreshToken } = await exchangeForTokens({
        userId: OTHER_MEMBER_USER_ID,
      });

      const { id } = await findOtherMemberAuthorization();

      const revokeResponse = await makeMetadataApiRequest(
        revokeWorkspaceAuthorizationOperation(id),
        APPLE_JANE_ADMIN_ACCESS_TOKEN,
      );

      expect(revokeResponse.body.errors).toBeUndefined();
      expect(
        revokeResponse.body.data.revokeWorkspaceApplicationAuthorization,
      ).toBe(true);

      const tokenResponse = await postToken({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: testRegistration.oAuthClientId,
        client_secret: testClientSecret,
      }).expect(400);

      expect(tokenResponse.body.error).toBe('invalid_grant');
      expect(await findOtherMemberAuthorization()).toBeUndefined();
    });

    it('should refuse the workspace list and revoke to a member who does not manage applications', async () => {
      await exchangeForTokens();

      const { id } = await findListedAuthorization();

      const listResponse = await makeMetadataApiRequest(
        LIST_WORKSPACE_AUTHORIZATIONS_OPERATION,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(listResponse.body.errors).toBeDefined();

      const revokeResponse = await makeMetadataApiRequest(
        revokeWorkspaceAuthorizationOperation(id),
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(revokeResponse.body.errors).toBeDefined();
      expect(await findListedAuthorization()).toBeDefined();
    });

    it('should not let another user see or revoke the authorization', async () => {
      await exchangeForTokens();

      const { id } = await findListedAuthorization();

      expect(
        await findListedAuthorization(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).toBeUndefined();

      const revokeResponse = await revokeListedAuthorization(
        id,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(revokeResponse.body.data.revokeApplicationAuthorization).toBe(
        false,
      );
      expect((await findAuthorization()).revokedAt).toBeNull();
    });
  });
});
