import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import {
  type FakeMcpServer,
  startFakeMcpServer,
} from 'test/integration/metadata/suites/utils/mcp-server-fake-server.util';
import {
  getMcpServer,
  syncMcpServerTools,
  updateMcpServer,
} from 'test/integration/metadata/suites/utils/mcp-server-test.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import {
  type ConnectionProviderManifest,
  type McpServerManifest,
} from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const CONNECTION_PROVIDER_ID = uuidv4();
const REPLACEMENT_CONNECTION_PROVIDER_ID = uuidv4();
const MCP_SERVER_ID = uuidv4();

const CONNECTION_PROVIDER: ConnectionProviderManifest = {
  universalIdentifier: CONNECTION_PROVIDER_ID,
  name: 'github',
  displayName: 'GitHub',
  type: 'oauth',
  oauth: {
    authorizationEndpoint: 'https://github.com/login/oauth/authorize',
    tokenEndpoint: 'https://github.com/login/oauth/access_token',
    scopes: ['repo'],
    clientIdVariable: 'GITHUB_CLIENT_ID',
    clientSecretVariable: 'GITHUB_CLIENT_SECRET',
  },
};

const buildMcpServer = (
  overrides: Partial<McpServerManifest> = {},
): McpServerManifest => ({
  universalIdentifier: MCP_SERVER_ID,
  name: 'github',
  label: 'GitHub',
  url: 'https://api.githubcopilot.com/mcp/',
  connectionProvider: { universalIdentifier: CONNECTION_PROVIDER_ID },
  ...overrides,
});

const syncMcpServers = ({
  mcpServers,
  connectionProviders = [CONNECTION_PROVIDER],
  expectToFail = false,
}: {
  mcpServers: McpServerManifest[];
  connectionProviders?: ConnectionProviderManifest[];
  expectToFail?: boolean;
}) =>
  syncApplication({
    manifest: buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: {
        connectionProviders,
        mcpServers,
      },
    }),
    expectToFail,
  });

const findMcpServers = async (): Promise<
  {
    id: string;
    name: string;
    label: string;
    url: string;
    isActive: boolean;
    connectionProviderUniversalIdentifier: string | null;
  }[]
> =>
  globalThis.testDataSource.query(
    `SELECT ms.id, ms.name, ms.label, ms.url, ms."isActive",
            cp."universalIdentifier" AS "connectionProviderUniversalIdentifier"
       FROM core."mcpServer" ms
       JOIN core."application" app ON app.id = ms."applicationId"
       LEFT JOIN core."connectionProvider" cp ON cp.id = ms."connectionProviderId"
      WHERE app."universalIdentifier" = $1
      ORDER BY ms.name`,
    [TEST_APP_ID],
  );

describe('MCP server manifest sync', () => {
  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App for testing MCP servers',
      sourcePath: 'test-mcp-server-sync',
    });
  }, 60000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('stores an MCP server linked to its connection provider', async () => {
    await syncMcpServers({ mcpServers: [buildMcpServer()] });

    expect(await findMcpServers()).toEqual([
      {
        id: expect.any(String),
        name: 'github',
        label: 'GitHub',
        url: 'https://api.githubcopilot.com/mcp/',
        isActive: true,
        connectionProviderUniversalIdentifier: CONNECTION_PROVIDER_ID,
      },
    ]);
  }, 60000);

  it('stores a public MCP server without connection provider', async () => {
    await syncMcpServers({
      mcpServers: [
        buildMcpServer({
          name: 'docs',
          label: 'Docs',
          url: 'https://docs.example.com/mcp',
          connectionProvider: undefined,
        }),
      ],
    });

    expect(await findMcpServers()).toEqual([
      expect.objectContaining({
        name: 'docs',
        connectionProviderUniversalIdentifier: null,
      }),
    ]);
  }, 60000);

  it('refuses a connection provider that is not in the application', async () => {
    const { errors } = await syncMcpServers({
      mcpServers: [
        buildMcpServer({
          connectionProvider: { universalIdentifier: uuidv4() },
        }),
      ],
      expectToFail: true,
    });

    expect(JSON.stringify(errors)).toContain('Connection provider not found');
    expect(await findMcpServers()).toEqual([]);
  }, 60000);

  it('refuses a name that is not a snake_case tool prefix', async () => {
    const { errors } = await syncMcpServers({
      mcpServers: [buildMcpServer({ name: 'Git-Hub' })],
      expectToFail: true,
    });

    expect(JSON.stringify(errors)).toContain('Invalid MCP server name');
  }, 60000);

  it('updates the label of an MCP server on re-sync', async () => {
    await syncMcpServers({ mcpServers: [buildMcpServer()] });
    await syncMcpServers({
      mcpServers: [buildMcpServer({ label: 'GitHub Enterprise' })],
    });

    expect(await findMcpServers()).toEqual([
      expect.objectContaining({ label: 'GitHub Enterprise' }),
    ]);
  }, 60000);

  it('deletes an MCP server the manifest no longer declares', async () => {
    await syncMcpServers({ mcpServers: [buildMcpServer()] });
    await syncMcpServers({ mcpServers: [] });

    expect(await findMcpServers()).toEqual([]);
  }, 60000);

  it('keeps an MCP server the workspace deactivated on re-sync', async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
      value: true,
      expectToFail: false,
    });
    await syncMcpServers({ mcpServers: [buildMcpServer()] });

    const [mcpServer] = await findMcpServers();
    const response = await updateMcpServer({
      id: mcpServer.id,
      update: { isActive: false },
    });

    expect(response.body.errors).toBeUndefined();

    await syncMcpServers({
      mcpServers: [buildMcpServer({ label: 'GitHub Enterprise' })],
    });

    expect(await findMcpServers()).toEqual([
      expect.objectContaining({
        label: 'GitHub Enterprise',
        isActive: false,
      }),
    ]);
  }, 60000);

  describe('once the workspace fetched the tools', () => {
    let fakeMcpServer: FakeMcpServer;

    const buildPublicMcpServer = (
      overrides: Partial<McpServerManifest> = {},
    ): McpServerManifest =>
      buildMcpServer({
        url: fakeMcpServer.url,
        connectionProvider: undefined,
        ...overrides,
      });

    const syncMcpServerAndFetchTools = async () => {
      await syncMcpServers({ mcpServers: [buildPublicMcpServer()] });

      const [{ id }] = await findMcpServers();
      const response = await syncMcpServerTools({ id });

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.syncMcpServerTools).toMatchObject({
        tools: [{ name: 'search_docs' }],
        toolsSyncedAt: expect.any(String),
        toolsSyncError: null,
      });

      return response.body.data.syncMcpServerTools;
    };

    beforeAll(async () => {
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
        value: true,
        expectToFail: false,
      });
      await updateConfigVariable({
        input: {
          key: 'OUTBOUND_HTTP_ALLOWED_INTERNAL_HOSTS',
          value: ['127.0.0.1'],
        },
      });
      fakeMcpServer = await startFakeMcpServer();
    });

    afterAll(async () => {
      await fakeMcpServer.close();
      await updateConfigVariable({
        input: { key: 'OUTBOUND_HTTP_ALLOWED_INTERNAL_HOSTS', value: [] },
      });
    });

    it('accepts a re-sync and keeps the tools while the url is unchanged', async () => {
      const { id, tools, toolsSyncedAt } = await syncMcpServerAndFetchTools();

      const unchangedSync = await syncMcpServers({
        mcpServers: [buildPublicMcpServer()],
      });
      const relabelSync = await syncMcpServers({
        mcpServers: [buildPublicMcpServer({ label: 'GitHub Enterprise' })],
      });

      expect(unchangedSync.errors).toBeUndefined();
      expect(relabelSync.errors).toBeUndefined();

      const response = await getMcpServer(id);

      expect(response.body.data.mcpServer).toMatchObject({
        label: 'GitHub Enterprise',
        tools,
        toolsSyncedAt,
        toolsSyncError: null,
      });
    }, 60000);

    it('clears the tools when a re-sync moves the server to another url', async () => {
      const { id } = await syncMcpServerAndFetchTools();

      const { errors } = await syncMcpServers({
        mcpServers: [
          buildPublicMcpServer({ url: 'https://moved.example.com/mcp' }),
        ],
      });

      expect(errors).toBeUndefined();

      const response = await getMcpServer(id);

      expect(response.body.data.mcpServer).toMatchObject({
        url: 'https://moved.example.com/mcp',
        tools: [],
        toolsSyncedAt: null,
        toolsSyncError: null,
      });
    }, 60000);

    it.each<{
      title: string;
      nextConnectionProviders: ConnectionProviderManifest[];
    }>([
      {
        title: 'replaced by one with a new name',
        nextConnectionProviders: [
          {
            ...CONNECTION_PROVIDER,
            universalIdentifier: REPLACEMENT_CONNECTION_PROVIDER_ID,
            name: 'github-enterprise',
          },
        ],
      },
      {
        title: 'replaced by one with the same name',
        nextConnectionProviders: [
          {
            ...CONNECTION_PROVIDER,
            universalIdentifier: REPLACEMENT_CONNECTION_PROVIDER_ID,
          },
        ],
      },
      { title: 'removed', nextConnectionProviders: [] },
    ])(
      'keeps the server and its tools when its connection provider is $title',
      async ({ nextConnectionProviders }) => {
        const { id, tools, toolsSyncedAt } = await syncMcpServerAndFetchTools();

        const linkSync = await syncMcpServers({
          mcpServers: [
            buildPublicMcpServer({
              connectionProviderUniversalIdentifier: CONNECTION_PROVIDER_ID,
            }),
          ],
        });

        expect(linkSync.errors).toBeUndefined();
        expect(await findMcpServers()).toEqual([
          expect.objectContaining({
            id,
            connectionProviderUniversalIdentifier: CONNECTION_PROVIDER_ID,
          }),
        ]);

        const [nextConnectionProvider] = nextConnectionProviders;
        const nextSync = await syncMcpServers({
          connectionProviders: nextConnectionProviders,
          mcpServers: [
            buildPublicMcpServer({
              connectionProviderUniversalIdentifier:
                nextConnectionProvider?.universalIdentifier,
            }),
          ],
        });

        expect(nextSync.errors).toBeUndefined();
        expect(await findMcpServers()).toEqual([
          expect.objectContaining({
            id,
            connectionProviderUniversalIdentifier:
              nextConnectionProvider?.universalIdentifier ?? null,
          }),
        ]);

        const response = await getMcpServer(id);

        expect(response.body.data.mcpServer).toMatchObject({
          tools,
          toolsSyncedAt,
          toolsSyncError: null,
        });
      },
      60000,
    );
  });
});
