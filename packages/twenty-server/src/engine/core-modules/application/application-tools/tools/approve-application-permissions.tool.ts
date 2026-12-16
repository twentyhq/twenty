import { ToolCategory } from 'twenty-shared/ai';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { APPROVE_APPLICATION_PERMISSIONS_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { getApplicationChangeApproval } from 'src/engine/core-modules/application/application-tools/utils/get-application-change-approval.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const APPROVE_APPLICATION_PERMISSIONS_TOOL_NAME =
  'approve_application_permissions';

const approveApplicationPermissionsInputSchema = z.strictObject({
  universalIdentifier: z
    .uuid()
    .describe('The universalIdentifier of an installed application.'),
  version: z
    .string()
    .describe(
      'The installed version whose pendingPermissions, from list_applications, are approved.',
    ),
});

@DefineTool({
  name: APPROVE_APPLICATION_PERMISSIONS_TOOL_NAME,
  category: ToolCategory.APPLICATION,
  accessPolicy: APPROVE_APPLICATION_PERMISSIONS_ACCESS_POLICY,
  icon: 'IconLock',
  isDestructive: true,
  approval: { template: 'application' },
  description:
    "Approve the pendingPermissions an upgrade of an installed application asks for, as listed by list_applications. It needs the user's approval: propose this tool with propose_tool_call rather than calling it, and the user reviews the permissions on the approval card.",
})
export class ApproveApplicationPermissionsTool extends BaseTool<
  typeof approveApplicationPermissionsInputSchema
> {
  readonly inputSchema = approveApplicationPermissionsInputSchema;

  constructor(
    private readonly applicationToolsService: ApplicationToolsService,
    private readonly applicationService: ApplicationService,
    private readonly applicationGrantRoleService: ApplicationGrantRoleService,
  ) {
    super();
  }

  async execute({
    input: { universalIdentifier, version },
    context,
  }: ToolExecuteArgs<
    typeof approveApplicationPermissionsInputSchema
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

    const approval = getApplicationChangeApproval({
      context,
      toolName: APPROVE_APPLICATION_PERMISSIONS_TOOL_NAME,
      actionDescription: `Approving the permissions of ${application.name}`,
    });

    if (!approval.isApproved) {
      return approval.output;
    }

    // an external MCP host shows a bare identifier, not the access being granted
    if (!approval.isApprovedInTwenty) {
      const settingsUrl = this.applicationToolsService.buildSettingsUrl({
        authContext,
        pathname: getSettingsPath(SettingsPath.ApplicationDetail, {
          applicationId: application.id,
        }),
      });

      return {
        success: false,
        message: `Approving the permissions of ${application.name} is done from Twenty`,
        error: `Ask the user to approve them ${isDefined(settingsUrl) ? `on its page: ${settingsUrl}` : 'in Settings > Applications'}`,
      };
    }

    await this.applicationGrantRoleService.approvePendingPermissions({
      workspaceId,
      applicationId: application.id,
      applicationVersion: version,
    });

    return {
      success: true,
      message: `Approved the permissions of ${application.name} ${version}`,
    };
  }
}
