import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { APPLICATION_TOOLS_READ_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const LIST_APPLICATIONS_TOOL_NAME = 'list_applications';

const listApplicationsInputSchema = z.strictObject({
  universalIdentifier: z
    .uuid()
    .optional()
    .describe('Return only this application, with its objects.'),
});

@DefineTool({
  name: LIST_APPLICATIONS_TOOL_NAME,
  category: ToolCategory.APPLICATION,
  accessPolicy: APPLICATION_TOOLS_READ_ACCESS_POLICY,
  icon: 'IconApps',
  isReadOnly: true,
  description:
    'List the applications installed in the workspace, with their version, settings (secret values are never returned, only whether they are set, and personal settings come without a status), whether required settings are still missing, and the pendingPermissions an upgrade asks for that still wait for approval.',
})
export class ListApplicationsTool extends BaseTool<
  typeof listApplicationsInputSchema
> {
  readonly inputSchema = listApplicationsInputSchema;

  constructor(
    private readonly applicationToolsService: ApplicationToolsService,
  ) {
    super();
  }

  async execute({
    input: { universalIdentifier },
    context: { workspaceId, authContext, application: callingApplication },
  }: ToolExecuteArgs<typeof listApplicationsInputSchema>): Promise<ToolOutput> {
    const applications = (
      await this.applicationToolsService.findInstalledApplications({
        workspaceId,
        authContext,
        universalIdentifier,
      })
    ).filter((application) =>
      isApplicationInCallingApplicationScope({
        callingApplication,
        applicationId: application.id,
        operation: 'read',
        workspaceCustomApplicationId:
          authContext?.workspace.workspaceCustomApplicationId,
      }),
    );

    const needingSetupCount = applications.filter(
      ({ isConfigured }) => !isConfigured,
    ).length;

    return {
      success: true,
      message:
        needingSetupCount > 0
          ? `Found ${applications.length} application(s), ${needingSetupCount} missing required settings`
          : `Found ${applications.length} application(s)`,
      result: { applications, count: applications.length },
    };
  }
}
