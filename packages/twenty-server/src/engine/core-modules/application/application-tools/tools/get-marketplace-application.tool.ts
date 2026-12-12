import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { MARKETPLACE_TOOLS_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const GET_MARKETPLACE_APPLICATION_TOOL_NAME =
  'get_marketplace_application';

const getMarketplaceApplicationInputSchema = z.object({
  universalIdentifier: z
    .uuid()
    .describe('The universalIdentifier returned by search_marketplace.'),
});

@DefineTool({
  name: GET_MARKETPLACE_APPLICATION_TOOL_NAME,
  category: ToolCategory.APPLICATION,
  accessPolicy: MARKETPLACE_TOOLS_ACCESS_POLICY,
  icon: 'IconShoppingBag',
  isReadOnly: true,
  description:
    'Describe a reviewed marketplace app or MCP server before installing it: what it does, the permissions its role grants, the objects it adds, the device capabilities it requests, its pricing, and the settings to fill in after install.',
})
export class GetMarketplaceApplicationTool extends BaseTool<
  typeof getMarketplaceApplicationInputSchema
> {
  readonly inputSchema = getMarketplaceApplicationInputSchema;

  constructor(
    private readonly applicationToolsService: ApplicationToolsService,
    private readonly applicationService: ApplicationService,
  ) {
    super();
  }

  async execute({
    input: { universalIdentifier },
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<
    typeof getMarketplaceApplicationInputSchema
  >): Promise<ToolOutput> {
    const reviewedApp =
      await this.applicationToolsService.findReviewedMarketplaceApp({
        workspaceId,
        universalIdentifier,
      });

    if (!isDefined(reviewedApp)) {
      return {
        success: false,
        message: 'No reviewed marketplace listing has this identifier',
        error:
          'Use a universalIdentifier returned by search_marketplace. Only apps reviewed by Twenty are available to the AI.',
      };
    }

    const installStatus = await this.findInstallStatus({
      workspaceId,
      authContext,
      universalIdentifier,
    });
    const application =
      this.applicationToolsService.toMarketplaceApplicationSummary({
        ...reviewedApp,
        authContext,
      });

    return {
      success: true,
      message: `${application.name}${installStatus.isInstalled ? ' (installed)' : ''}`,
      result: { application, ...installStatus },
    };
  }

  private async findInstallStatus({
    workspaceId,
    authContext,
    universalIdentifier,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    universalIdentifier: string;
  }): Promise<{ isInstalled?: boolean; installedVersion?: string }> {
    const canSeeInstalledApplications =
      await this.applicationToolsService.canSeeInstalledApplications(
        authContext,
      );

    if (!canSeeInstalledApplications) {
      return {};
    }

    const installedApplication =
      await this.applicationService.findOneApplication({
        universalIdentifier,
        workspaceId,
      });

    return {
      isInstalled: isDefined(installedApplication),
      installedVersion: installedApplication?.version ?? undefined,
    };
  }
}
