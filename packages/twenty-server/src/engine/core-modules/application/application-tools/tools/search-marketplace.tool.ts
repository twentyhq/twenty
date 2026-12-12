import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { MARKETPLACE_TOOLS_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const searchMarketplaceInputSchema = z.object({
  query: z
    .string()
    .optional()
    .describe(
      'Words to match against the name, description, category and author, e.g. "slack" or "enrichment". Omit to list everything.',
    ),
  kind: z
    .enum(['application', 'mcpServer', 'all'])
    .default('all')
    .describe(
      'application: Twenty apps (objects, automations, UI). mcpServer: connectors that give the AI tools from an external service. all: both.',
    ),
});

@DefineTool({
  name: 'search_marketplace',
  category: ToolCategory.APPLICATION,
  accessPolicy: MARKETPLACE_TOOLS_ACCESS_POLICY,
  icon: 'IconShoppingBag',
  isReadOnly: true,
  description:
    'Search the Twenty marketplace for apps and MCP servers that Twenty has reviewed. Only reviewed listings are returned. Use it when the user wants a capability the workspace lacks (an integration, enrichment, a connector for the AI), then get_marketplace_application for the details before proposing install_application.',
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
    input: { query, kind },
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<
    typeof searchMarketplaceInputSchema
  >): Promise<ToolOutput> {
    const canSeeInstalledApplications =
      await this.applicationToolsService.canSeeInstalledApplications(
        authContext,
      );
    const [apps, installedApplications] = await Promise.all([
      this.applicationToolsService.findReviewedMarketplaceApps({
        workspaceId,
        kind,
      }),
      canSeeInstalledApplications
        ? this.applicationService.findManyApplications(workspaceId)
        : [],
    ]);

    const installedUniversalIdentifiers = new Set(
      installedApplications.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    );
    const queryWords = (query ?? '')
      .toLowerCase()
      .split(/\s+/)
      .filter((word) => word.length > 0);

    // Filler words like "integration" must not hide a listing whose name matches
    const matchingApps = apps
      .map((app) => {
        const name = app.name.toLowerCase();
        const haystack =
          `${name} ${app.description} ${app.category} ${app.author}`.toLowerCase();

        return {
          app,
          nameMatchCount: queryWords.filter((word) => name.includes(word))
            .length,
          matchCount: queryWords.filter((word) => haystack.includes(word))
            .length,
        };
      })
      .filter(({ matchCount }) => queryWords.length === 0 || matchCount > 0)
      .sort(
        (first, second) =>
          second.nameMatchCount - first.nameMatchCount ||
          second.matchCount - first.matchCount,
      )
      .map(({ app }) => ({
        universalIdentifier: app.id,
        name: app.name,
        description: app.description,
        category: app.category,
        author: app.author,
        kind: app.hasMcpServers ? 'mcpServer' : 'application',
        ...(canSeeInstalledApplications
          ? { isInstalled: installedUniversalIdentifiers.has(app.id) }
          : {}),
      }));

    return {
      success: true,
      message:
        matchingApps.length > 0
          ? `Found ${matchingApps.length} reviewed listing(s), best match first`
          : `No reviewed listing matches. ${apps.length} reviewed listing(s) are available: call again without a query to see them all.`,
      result: { listings: matchingApps, count: matchingApps.length },
    };
  }
}
