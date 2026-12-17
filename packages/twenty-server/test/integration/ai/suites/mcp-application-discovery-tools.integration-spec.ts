import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { insertCatalogApplicationRegistration } from 'test/integration/metadata/suites/application/utils/insert-catalog-application-registration.util';
import { setupApplicationWithVariable } from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { ToolCategory } from 'twenty-shared/ai';

import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { MARKETPLACE_CATALOG_CACHE_ENTITY_ID } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-apps-cache.constant';
import { type InstalledApplicationSummary } from 'src/engine/core-modules/application/application-tools/types/application-tool-summary.type';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const UNKNOWN_UNIVERSAL_IDENTIFIER = '6f3c1f0e-7f0b-4f0e-9a55-0d8f6f1b7c21';
const REVIEWED_UNIVERSAL_IDENTIFIER = '0b9f6c52-3a41-4d0e-8f57-91c2d7e4a601';
const UNREVIEWED_UNIVERSAL_IDENTIFIER = '4e7a2d18-6c95-4b3f-a1d0-58f3b6c9e702';

type SearchMarketplaceResult = {
  listings: { universalIdentifier: string; isInstalled?: boolean }[];
};

const invalidateMarketplaceCatalog = () =>
  getAppProviderByClassName<CoreEntityCacheService>(
    'CoreEntityCacheService',
  ).invalidate('marketplaceCatalog', MARKETPLACE_CATALOG_CACHE_ENTITY_ID);

describe('MCP application discovery tools (integration)', () => {
  beforeAll(async () => {
    await insertCatalogApplicationRegistration({
      universalIdentifier: REVIEWED_UNIVERSAL_IDENTIFIER,
      name: 'Discovery reviewed app',
      sourcePackage: 'twenty-app-discovery-reviewed',
    });
    await insertCatalogApplicationRegistration({
      universalIdentifier: UNREVIEWED_UNIVERSAL_IDENTIFIER,
      name: 'Discovery unreviewed app',
      sourcePackage: 'twenty-app-discovery-unreviewed',
      isListed: false,
    });
    await invalidateMarketplaceCatalog();
  });

  afterAll(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM core."applicationRegistration" WHERE "universalIdentifier" = ANY($1)`,
      [[REVIEWED_UNIVERSAL_IDENTIFIER, UNREVIEWED_UNIVERSAL_IDENTIFIER]],
    );
    await invalidateMarketplaceCatalog();
  });

  it('should let an admin browse the marketplace and list installed applications', async () => {
    const catalog = await getMcpToolCatalog({
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(catalog[ToolCategory.APPLICATION].map(({ name }) => name)).toEqual(
      expect.arrayContaining(['list_applications', 'search_marketplace']),
    );

    const output = await executeToolThroughMcp<{
      applications: { universalIdentifier: string }[];
    }>({ toolName: 'list_applications', toolArguments: {} });

    expect(output.success).toBe(true);
    expect(
      output.result?.applications.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    ).toContain(TWENTY_STANDARD_APPLICATION.universalIdentifier);
  });

  it('should not say whether a personal setting is set', async () => {
    const application = await setupApplicationWithVariable({
      name: 'Discovery personal setting app',
      variableKey: 'SIGNATURE',
      variableScope: 'USER',
    });

    try {
      const output = await executeToolThroughMcp<{
        applications: Pick<InstalledApplicationSummary, 'variables'>[];
      }>({
        toolName: 'list_applications',
        toolArguments: { universalIdentifier: application.universalIdentifier },
      });
      const [variable] = output.result?.applications[0].variables ?? [];

      expect(variable).toMatchObject({ key: 'SIGNATURE', isPerUser: true });
      expect(variable).not.toHaveProperty('isSet');
    } finally {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: application.universalIdentifier,
      });
    }
  });

  it('should let a member without the Workspace Apps permission only browse', async () => {
    const catalog = await getMcpToolCatalog({
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(
      catalog[ToolCategory.APPLICATION].map(({ name }) => name).sort(),
    ).toEqual(['search_marketplace']);

    const result = await callMcpTool({
      toolName: 'execute_tool',
      toolArguments: { toolName: 'list_applications', arguments: {} },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(true);
    expect(JSON.parse(result.content[0].text)).toMatchObject({
      success: false,
      message: expect.stringContaining(
        'Tool "list_applications" needs the "Workspace Apps"',
      ),
    });
  });

  it('should tell an admin which reviewed apps are installed', async () => {
    const output = await executeToolThroughMcp<SearchMarketplaceResult>({
      toolName: 'search_marketplace',
      toolArguments: { query: 'discovery' },
    });

    expect(output.result?.listings).toEqual([
      expect.objectContaining({
        universalIdentifier: REVIEWED_UNIVERSAL_IDENTIFIER,
        isInstalled: false,
      }),
    ]);
  });

  it('should describe a reviewed listing in full', async () => {
    const output = await executeToolThroughMcp<SearchMarketplaceResult>({
      toolName: 'search_marketplace',
      toolArguments: { universalIdentifier: REVIEWED_UNIVERSAL_IDENTIFIER },
    });

    expect(output.result?.listings).toEqual([
      expect.objectContaining({
        universalIdentifier: REVIEWED_UNIVERSAL_IDENTIFIER,
        isReviewedByTwenty: true,
        isInstalled: false,
        variablesToConfigure: [],
      }),
    ]);
  });

  it.each([
    { title: 'a search', toolArguments: { query: 'discovery' } },
    {
      title: 'a full listing',
      toolArguments: { universalIdentifier: REVIEWED_UNIVERSAL_IDENTIFIER },
    },
  ])(
    'should keep the install status in $title from a member without the Workspace Apps permission',
    async ({ toolArguments }) => {
      const result = await callMcpTool({
        toolName: 'execute_tool',
        toolArguments: {
          toolName: 'search_marketplace',
          arguments: toolArguments,
        },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });
      const text = result.content[0].text;

      expect(text).toContain(REVIEWED_UNIVERSAL_IDENTIFIER);
      expect(text).not.toContain('isInstalled');
    },
  );

  it.each([
    {
      title: 'a listing Twenty has not reviewed',
      universalIdentifier: UNREVIEWED_UNIVERSAL_IDENTIFIER,
    },
    {
      title: 'an unknown identifier',
      universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER,
    },
  ])('should not describe $title', async ({ universalIdentifier }) => {
    const output = await executeToolThroughMcp({
      toolName: 'search_marketplace',
      toolArguments: { universalIdentifier },
    });

    expect(output).toMatchObject({
      success: false,
      message: 'No reviewed marketplace listing has this identifier',
    });
  });
});
