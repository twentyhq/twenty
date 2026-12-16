import { ToolCategory } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { z } from 'zod';

import { ApplicationInstallService } from 'src/engine/core-modules/application/application-install/application-install.service';
import { APPLICATION_TOOLS_WRITE_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { doesInstallNeedApprovalInTwenty } from 'src/engine/core-modules/application/application-tools/utils/does-install-need-approval-in-twenty.util';
import { getApplicationChangeApproval } from 'src/engine/core-modules/application/application-tools/utils/get-application-change-approval.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const INSTALL_APPLICATION_TOOL_NAME = 'install_application';

const installApplicationInputSchema = z.strictObject({
  universalIdentifier: z
    .uuid()
    .describe('The universalIdentifier of a reviewed marketplace listing.'),
});

@DefineTool({
  name: INSTALL_APPLICATION_TOOL_NAME,
  category: ToolCategory.APPLICATION,
  accessPolicy: APPLICATION_TOOLS_WRITE_ACCESS_POLICY,
  icon: 'IconDownload',
  isDestructive: true,
  isOpenWorld: true,
  approval: { template: 'application' },
  description:
    "Install a reviewed marketplace app or MCP server in the workspace. It needs the user's approval: when propose_tool_call is available, propose this tool with it rather than calling it, and the user reviews the app's permissions on the approval card; otherwise tell the user what its search_marketplace listing says it can access, and install once they agree. Only apps reviewed by Twenty can be installed. Afterwards, tell the user about the nextSteps left to them.",
})
export class InstallApplicationTool extends BaseTool<
  typeof installApplicationInputSchema
> {
  readonly inputSchema = installApplicationInputSchema;

  constructor(
    private readonly applicationToolsService: ApplicationToolsService,
    private readonly applicationService: ApplicationService,
    private readonly applicationInstallService: ApplicationInstallService,
  ) {
    super();
  }

  async execute({
    input: { universalIdentifier },
    context,
  }: ToolExecuteArgs<
    typeof installApplicationInputSchema
  >): Promise<ToolOutput> {
    const { workspaceId, authContext } = context;

    const reviewedApp =
      await this.applicationToolsService.findReviewedMarketplaceApp({
        workspaceId,
        universalIdentifier,
      });

    if (!isDefined(reviewedApp)) {
      return {
        success: false,
        message: 'Only apps reviewed by Twenty can be installed by the AI',
        error:
          'Use a universalIdentifier returned by search_marketplace. The user can install other apps themselves from Settings > Applications.',
      };
    }

    const existingApplication =
      await this.applicationService.findOneApplication({
        universalIdentifier,
        workspaceId,
      });

    if (isDefined(existingApplication)) {
      return {
        success: false,
        message: `${reviewedApp.detail.name} is already installed`,
        error: 'Use list_applications to see its settings.',
      };
    }

    const approval = getApplicationChangeApproval({
      context,
      toolName: INSTALL_APPLICATION_TOOL_NAME,
      actionDescription: `Installing ${reviewedApp.detail.name}`,
    });

    if (!approval.isApproved) {
      return approval.output;
    }

    const summary =
      this.applicationToolsService.toMarketplaceApplicationSummary({
        ...reviewedApp,
        authContext,
      });

    if (
      !approval.isApprovedInTwenty &&
      doesInstallNeedApprovalInTwenty(summary)
    ) {
      return {
        success: false,
        message: `${summary.name} charges the workspace or uses a camera or microphone, so it is installed from Twenty`,
        error: `Ask the user to review and install it ${isDefined(summary.settingsUrl) ? `on its page: ${summary.settingsUrl}` : 'in Settings > Applications'}`,
      };
    }

    await this.applicationInstallService.installApplication({
      appRegistrationId: reviewedApp.detail.id,
      workspaceId,
      hasUserApprovedCapabilities: true,
    });

    const [installedApplication] =
      await this.applicationToolsService.findInstalledApplications({
        workspaceId,
        authContext,
        universalIdentifier,
      });

    if (!isDefined(installedApplication)) {
      return {
        success: false,
        message: `${reviewedApp.detail.name} could not be read back after its install`,
        error:
          'Use list_applications to check whether it is installed before trying again.',
      };
    }

    const missingRequiredSettings =
      installedApplication.variablesToConfigure.filter(
        ({ isRequired }) => isRequired,
      );
    const accountsToConnect = [
      ...new Set(
        (reviewedApp.detail.manifest?.connectionProviders ?? []).map(
          ({ displayName }) => displayName,
        ),
      ),
    ];
    const nextSteps = [
      ...(isNonEmptyArray(missingRequiredSettings)
        ? [
            `Fill in ${missingRequiredSettings.map(({ label }) => label).join(', ')}: secrets in the app's settings page, other values with update_application_variable.`,
          ]
        : []),
      ...(isNonEmptyArray(accountsToConnect)
        ? [
            `Ask the user to connect their ${accountsToConnect.join(', ')} account on the app's settings page.`,
          ]
        : []),
    ];

    return {
      success: true,
      message: `Installed ${reviewedApp.detail.name}`,
      result: {
        application: installedApplication,
        nextSteps,
      },
    };
  }
}
