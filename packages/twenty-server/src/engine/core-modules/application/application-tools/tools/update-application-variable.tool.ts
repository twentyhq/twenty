import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { APPLICATION_TOOLS_WRITE_ACCESS_POLICY } from 'src/engine/core-modules/application/application-tools/constants/application-tools-access-policies.constant';
import { ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { getApplicationChangeApproval } from 'src/engine/core-modules/application/application-tools/utils/get-application-change-approval.util';
import { ApplicationVariableEntityService } from 'src/engine/core-modules/application/application-variable/application-variable.service';
import { plaintextStringSchema } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const UPDATE_APPLICATION_VARIABLE_TOOL_NAME =
  'update_application_variable';

const updateApplicationVariableInputSchema = z.object({
  universalIdentifier: z
    .uuid()
    .describe('The universalIdentifier of an installed application.'),
  key: z.string().describe('The variable key, as list_applications returns.'),
  value: plaintextStringSchema.describe(
    'The new value. JSON-encode arrays and objects.',
  ),
});

@DefineTool({
  name: UPDATE_APPLICATION_VARIABLE_TOOL_NAME,
  category: ToolCategory.APPLICATION,
  accessPolicy: APPLICATION_TOOLS_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  isDestructive: true,
  approval: { template: 'application' },
  description:
    "Change a workspace-wide setting of an installed application. Secret settings (API keys, tokens) are refused: the user pastes those in the app's settings page so they never pass through the AI. It needs the user's approval: when propose_tool_call is available, propose this tool with it rather than calling it.",
})
export class UpdateApplicationVariableTool extends BaseTool<
  typeof updateApplicationVariableInputSchema
> {
  readonly inputSchema = updateApplicationVariableInputSchema;

  constructor(
    private readonly applicationToolsService: ApplicationToolsService,
    private readonly applicationVariableService: ApplicationVariableEntityService,
  ) {
    super();
  }

  async execute({
    input: { universalIdentifier, key, value },
    context,
  }: ToolExecuteArgs<
    typeof updateApplicationVariableInputSchema
  >): Promise<ToolOutput> {
    const { workspaceId, authContext } = context;

    const [application] =
      await this.applicationToolsService.findInstalledApplications({
        workspaceId,
        authContext,
        universalIdentifier,
      });

    if (!isDefined(application)) {
      return {
        success: false,
        message: 'No installed application has this identifier',
        error: 'Use a universalIdentifier returned by list_applications.',
      };
    }

    const variable = application.variables.find(
      (applicationVariable) => applicationVariable.key === key,
    );

    if (!isDefined(variable)) {
      return {
        success: false,
        message: `${application.name} has no setting "${key}"`,
        error: `Its settings are: ${application.variables.map((applicationVariable) => applicationVariable.key).join(', ') || 'none'}.`,
      };
    }

    if (variable.isSecret) {
      return {
        success: false,
        message: `${variable.label} is a secret, so the AI cannot set it`,
        error: `Ask the user to paste it on ${application.name}'s settings page${isDefined(application.settingsUrl) ? `: ${application.settingsUrl}` : ''}. Never ask them to send it in the chat.`,
      };
    }

    if (variable.isPerUser) {
      return {
        success: false,
        message: `${variable.label} is a personal setting: each member sets their own`,
        error: `Point the user to ${application.name}'s settings page${isDefined(application.settingsUrl) ? `: ${application.settingsUrl}` : ''}.`,
      };
    }

    const approval = getApplicationChangeApproval({
      context,
      toolName: UPDATE_APPLICATION_VARIABLE_TOOL_NAME,
      actionDescription: `Changing ${application.name}'s ${variable.label}`,
    });

    if (!approval.isApproved) {
      return approval.output;
    }

    await this.applicationVariableService.update({
      key,
      plainTextValue: value,
      applicationId: application.id,
      workspaceId,
    });

    return {
      success: true,
      message: `Updated ${application.name}'s ${variable.label}`,
    };
  }
}
