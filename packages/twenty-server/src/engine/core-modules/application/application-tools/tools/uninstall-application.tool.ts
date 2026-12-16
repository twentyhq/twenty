import { ToolCategory } from 'twenty-shared/ai';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { ApplicationUninstallRunnerService } from 'src/engine/core-modules/application/application-install/services/application-uninstall-runner.service';
import { APPLICATION_TOOLS_WRITE_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { getApplicationChangeApproval } from 'src/engine/core-modules/application/application-tools/utils/get-application-change-approval.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const UNINSTALL_APPLICATION_TOOL_NAME = 'uninstall_application';

const uninstallApplicationInputSchema = z.strictObject({
  universalIdentifier: z
    .uuid()
    .describe('The universalIdentifier of an installed application.'),
});

@DefineTool({
  name: UNINSTALL_APPLICATION_TOOL_NAME,
  category: ToolCategory.APPLICATION,
  accessPolicy: APPLICATION_TOOLS_WRITE_ACCESS_POLICY,
  icon: 'IconTrash',
  isDestructive: true,
  approval: { template: 'application' },
  description:
    "Uninstall an application. This removes the objects it created together with all their records, and cannot be undone. It needs the user's approval: when propose_tool_call is available, propose this tool with it rather than calling it. Otherwise only an app that holds no data can be uninstalled here: the user uninstalls the others from Twenty.",
})
export class UninstallApplicationTool extends BaseTool<
  typeof uninstallApplicationInputSchema
> {
  readonly inputSchema = uninstallApplicationInputSchema;

  constructor(
    private readonly applicationToolsService: ApplicationToolsService,
    private readonly applicationService: ApplicationService,
    private readonly applicationUninstallRunnerService: ApplicationUninstallRunnerService,
  ) {
    super();
  }

  async execute({
    input: { universalIdentifier },
    context,
  }: ToolExecuteArgs<
    typeof uninstallApplicationInputSchema
  >): Promise<ToolOutput> {
    const { workspaceId, authContext } = context;

    const application = await this.applicationService.findOneApplication({
      universalIdentifier,
      workspaceId,
    });

    if (!isDefined(application)) {
      return {
        success: false,
        message: 'No installed application has this identifier',
        error: 'Use a universalIdentifier returned by list_applications.',
      };
    }

    if (!application.canBeUninstalled) {
      return {
        success: false,
        message: `${application.name} is part of Twenty and cannot be uninstalled`,
      };
    }

    const approval = getApplicationChangeApproval({
      context,
      toolName: UNINSTALL_APPLICATION_TOOL_NAME,
      actionDescription: `Uninstalling ${application.name}`,
    });

    if (!approval.isApproved) {
      return approval.output;
    }

    if (
      !approval.isApprovedInTwenty &&
      (await this.applicationToolsService.hasApplicationAddedFields({
        workspaceId,
        applicationId: application.id,
      }))
    ) {
      const settingsUrl = this.applicationToolsService.buildSettingsUrl({
        authContext,
        pathname: getSettingsPath(SettingsPath.ApplicationDetail, {
          applicationId: application.id,
        }),
      });

      return {
        success: false,
        message: `Uninstalling ${application.name} deletes data, so it is done from Twenty`,
        error: `Ask the user to uninstall it ${isDefined(settingsUrl) ? `on its page: ${settingsUrl}` : 'in Settings > Applications'}`,
      };
    }

    await this.applicationUninstallRunnerService.uninstallApplication({
      universalIdentifier,
      workspaceId,
    });

    return {
      success: true,
      message: `Uninstalled ${application.name}`,
    };
  }
}
