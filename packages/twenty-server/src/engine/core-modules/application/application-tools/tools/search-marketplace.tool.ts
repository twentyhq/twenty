import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { MARKETPLACE_TOOLS_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { rankMarketplaceListings } from 'src/engine/core-modules/application/application-tools/utils/rank-marketplace-listings.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const SEARCH_MARKETPLACE_TOOL_NAME = 'search_marketplace';

const searchMarketplaceInputSchema = z.strictObject({
  universalIdentifier: z
    .uuid()
    .optional()
    .describe(
      'Return only this listing, in full: the permissions its role grants, the objects it adds, the device capabilities it requests, its pricing, and the settings to fill in after install. query and kind are then ignored.',
    ),
  query: z
    .string()
    .optional()
    .describe(
      'Words to match against the name, description, categories and author, e.g. "slack" or "enrichment". Omit to list everything.',
    ),
  kind: z
    .enum(['application', 'mcpServer', 'all'])
    .default('all')
    .describe(
      'application: Twenty apps (objects, automations, UI). mcpServer: connectors that give the AI tools from an external service. all: both.',
    ),
});

@DefineTool({
  name: SEARCH_MARKETPLACE_TOOL_NAME,
  category: ToolCategory.APPLICATION,
  accessPolicy: MARKETPLACE_TOOLS_ACCESS_POLICY,
  icon: 'IconShoppingBag',
  isReadOnly: true,
  description:
    'Search the Twenty marketplace for apps and MCP servers that Twenty has reviewed. Only reviewed listings are returned. Use it when the user wants a capability the workspace lacks (an integration, enrichment, a connector for the AI), then call it again with a universalIdentifier to read the full listing before proposing install_application.',
})
export class SearchMarketplaceTool extends BaseTool<
  typeof searchMarketplaceInputSchema
> {
  readonly inputSchema = searchMarketplaceInputSchema;

  constructor(
    private readonly applicationToolsService: ApplicationToolsService,
    private readonly applicationService: ApplicationService,
  ) {
    super();
  }

  async execute({
    input: { universalIdentifier, query, kind },
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<
    typeof searchMarketplaceInputSchema
  >): Promise<ToolOutput> {
    if (isDefined(universalIdentifier)) {
      return this.describeListing({
        universalIdentifier,
        workspaceId,
        authContext,
      });
    }

    const [listings, installedVersions] = await Promise.all([
      this.applicationToolsService.findReviewedMarketplaceApps({
        workspaceId,
        kind,
      }),
      this.findInstalledVersions({ workspaceId, authContext }),
    ]);

    const matchingListings = rankMarketplaceListings({ listings, query }).map(
      (listing) => ({
        universalIdentifier: listing.id,
        name: listing.name,
        description: listing.description,
        categories: listing.categories,
        author: listing.author,
        kind: listing.hasMcpServers ? 'mcpServer' : 'application',
        isInstalled: installedVersions?.has(listing.id),
      }),
    );

    return {
      success: true,
      message:
        matchingListings.length > 0
          ? `Found ${matchingListings.length} reviewed listing(s), best match first`
          : `No reviewed listing matches. ${listings.length} reviewed listing(s) are available: call again without a query to see them all.`,
      result: { listings: matchingListings, count: matchingListings.length },
    };
  }

  private async describeListing({
    universalIdentifier,
    workspaceId,
    authContext,
  }: {
    universalIdentifier: string;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ToolOutput> {
    const [reviewedApp, installedVersions] = await Promise.all([
      this.applicationToolsService.findReviewedMarketplaceApp({
        workspaceId,
        universalIdentifier,
      }),
      this.findInstalledVersions({ workspaceId, authContext }),
    ]);

    if (!isDefined(reviewedApp)) {
      return {
        success: false,
        message: 'No reviewed marketplace listing has this identifier',
        error:
          'Call again without a universalIdentifier to find one. Only apps reviewed by Twenty are available to the AI.',
      };
    }

    const isInstalled = installedVersions?.has(universalIdentifier);
    const listing = {
      ...this.applicationToolsService.toMarketplaceApplicationSummary({
        ...reviewedApp,
        authContext,
      }),
      isInstalled,
      installedVersion:
        installedVersions?.get(universalIdentifier) ?? undefined,
    };

    return {
      success: true,
      message: `${listing.name}${isInstalled ? ' (installed)' : ''}`,
      result: { listings: [listing], count: 1 },
    };
  }

  private async findInstalledVersions({
    workspaceId,
    authContext,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<Map<string, string | null> | undefined> {
    const canSeeInstalledApplications =
      await this.applicationToolsService.canSeeInstalledApplications(
        authContext,
      );

    if (!canSeeInstalledApplications) {
      return undefined;
    }

    const installedApplications =
      await this.applicationService.findManyApplications(workspaceId);

    return new Map(
      installedApplications.map(({ universalIdentifier, version }) => [
        universalIdentifier,
        version,
      ]),
    );
  }
}
