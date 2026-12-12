import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { PermissionFlagType } from 'twenty-shared/constants';
import { EmailOperation } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import {
  ACTION_TOOL_LABELS,
  type ActionToolId,
} from 'src/engine/core-modules/tool-provider/constants/action-tool-label.constant';
import { EMAIL_TOOL_APPROVALS } from 'src/engine/core-modules/tool-provider/constants/email-tool-approvals.constant';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import {
  type ToolProvider,
  type ToolProviderExecuteArgs,
} from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ActionToolLabel } from 'src/engine/core-modules/tool-provider/types/action-tool-label.type';
import { translateToolLabel } from 'src/engine/core-modules/tool-provider/utils/translate-tool-label.util';
import { humanizeToolName } from 'src/engine/core-modules/tool-provider/utils/humanize-tool-name.util';

import { type ToolApproval, ToolCategory } from 'twenty-shared/ai';
import { toToolJsonSchema } from 'src/engine/core-modules/record-crud/utils/to-tool-json-schema.util';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { CodeInterpreterService } from 'src/engine/core-modules/code-interpreter/code-interpreter.service';
import { CreateCalendarEventTool } from 'src/engine/core-modules/tool/tools/calendar-tool/create-calendar-event-tool';
import { CodeInterpreterTool } from 'src/engine/core-modules/tool/tools/code-interpreter-tool/code-interpreter-tool';
import { DraftEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/draft-email-tool';
import { ListConnectedAccountsTool } from 'src/engine/core-modules/tool/tools/email-tool/list-connected-accounts-tool';
import { SendEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/send-email-tool';
import { CompleteFileUploadTool } from 'src/engine/core-modules/tool/tools/file-upload-tool/complete-file-upload-tool';
import { CreateFileUploadTool } from 'src/engine/core-modules/tool/tools/file-upload-tool/create-file-upload-tool';
import { HttpTool } from 'src/engine/core-modules/tool/tools/http-tool/http-tool';
import { ReadFileTool } from 'src/engine/core-modules/tool/tools/read-file-tool/read-file-tool';
import { ExtractJsonPathsTool } from 'src/engine/core-modules/tool/tools/output-navigation-tool/extract-json-paths-tool';
import { SearchOutputTool } from 'src/engine/core-modules/tool/tools/output-navigation-tool/search-output-tool';
import { SearchHelpCenterTool } from 'src/engine/core-modules/tool/tools/search-help-center-tool/search-help-center-tool';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { type ConnectedAccountToolCapability } from 'src/engine/metadata-modules/connected-account/types/connected-account-tool-capability.type';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { SaveCampaignTool } from 'src/modules/emailing/tools/save-campaign-tool';

const CONNECTED_ACCOUNT_CAPABILITY_BY_TOOL_NAME: Record<
  string,
  ConnectedAccountToolCapability
> = {
  send_email: EmailOperation.SEND,
  draft_email: EmailOperation.DRAFT,
  create_calendar_event: 'CREATE_CALENDAR_EVENT',
};

@Injectable()
export class ActionToolProvider implements ToolProvider {
  readonly category = ToolCategory.ACTION;

  private readonly toolMap: Map<string, Tool>;

  constructor(
    private readonly httpTool: HttpTool,
    private readonly sendEmailTool: SendEmailTool,
    private readonly draftEmailTool: DraftEmailTool,
    private readonly listConnectedAccountsTool: ListConnectedAccountsTool,
    private readonly createCalendarEventTool: CreateCalendarEventTool,
    private readonly searchHelpCenterTool: SearchHelpCenterTool,
    private readonly createFileUploadTool: CreateFileUploadTool,
    private readonly completeFileUploadTool: CompleteFileUploadTool,
    private readonly codeInterpreterTool: CodeInterpreterTool,
    private readonly extractJsonPathsTool: ExtractJsonPathsTool,
    private readonly searchOutputTool: SearchOutputTool,
    private readonly saveCampaignTool: SaveCampaignTool,
    private readonly readFileTool: ReadFileTool,
    private readonly codeInterpreterService: CodeInterpreterService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly connectedAccountMetadataService: ConnectedAccountMetadataService,
    private readonly i18nService: I18nService,
  ) {
    this.toolMap = new Map<string, Tool>([
      ['http_request', this.httpTool],
      ['send_email', this.sendEmailTool],
      ['draft_email', this.draftEmailTool],
      ['list_connected_accounts', this.listConnectedAccountsTool],
      ['create_calendar_event', this.createCalendarEventTool],
      ['search_help_center', this.searchHelpCenterTool],
      ['create_file_upload', this.createFileUploadTool],
      ['complete_file_upload', this.completeFileUploadTool],
      ['code_interpreter', this.codeInterpreterTool],
      ['extract_json_paths', this.extractJsonPathsTool],
      ['search_output', this.searchOutputTool],
      ['save_campaign', this.saveCampaignTool],
      ['read_file', this.readFileTool],
    ]);
  }

  async isAvailable(_context: ToolContext): Promise<boolean> {
    return true;
  }

  async generateDescriptors(
    context: ToolContext,
    options?: GenerateDescriptorOptions,
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const includeSchemas = options?.includeSchemas ?? true;
    const descriptors: (ToolIndexEntry | ToolDescriptor)[] = [];

    const hasHttpPermission =
      await this.settingPermissionsService.hasPermissionFlag({
        authContext: context.authContext,
        permissionFlag: PermissionFlagType.HTTP_REQUEST_TOOL,
      });

    if (hasHttpPermission) {
      descriptors.push(
        this.buildDescriptor(
          'http_request',
          this.httpTool,
          includeSchemas,
          context.locale,
          { isDestructive: true },
        ),
      );
    }

    const hasEmailPermission =
      await this.settingPermissionsService.hasPermissionFlag({
        authContext: context.authContext,
        permissionFlag: PermissionFlagType.SEND_EMAIL_TOOL,
      });

    if (hasEmailPermission) {
      descriptors.push(
        this.buildDescriptor(
          'send_email',
          this.sendEmailTool,
          includeSchemas,
          context.locale,
          { approval: EMAIL_TOOL_APPROVALS.send_email, isDestructive: true },
        ),
      );
      descriptors.push(
        this.buildDescriptor(
          'draft_email',
          this.draftEmailTool,
          includeSchemas,
          context.locale,
          { approval: EMAIL_TOOL_APPROVALS.draft_email },
        ),
      );
      descriptors.push(
        this.buildDescriptor(
          'list_connected_accounts',
          this.listConnectedAccountsTool,
          includeSchemas,
          context.locale,
        ),
      );
    }

    const hasCreateCalendarEventPermission =
      await this.settingPermissionsService.hasPermissionFlag({
        authContext: context.authContext,
        permissionFlag: PermissionFlagType.CREATE_CALENDAR_EVENT_TOOL,
      });

    if (hasCreateCalendarEventPermission) {
      descriptors.push(
        this.buildDescriptor(
          'create_calendar_event',
          this.createCalendarEventTool,
          includeSchemas,
          context.locale,
          { isDestructive: true },
        ),
      );
    }

    const hasUploadFilePermission =
      await this.settingPermissionsService.hasPermissionFlag({
        authContext: context.authContext,
        permissionFlag: PermissionFlagType.UPLOAD_FILE,
      });

    if (hasUploadFilePermission) {
      descriptors.push(
        this.buildDescriptor(
          'create_file_upload',
          this.createFileUploadTool,
          includeSchemas,
          context.locale,
        ),
      );
      descriptors.push(
        this.buildDescriptor(
          'complete_file_upload',
          this.completeFileUploadTool,
          includeSchemas,
          context.locale,
        ),
      );
    }

    descriptors.push(
      this.buildDescriptor(
        'read_file',
        this.readFileTool,
        includeSchemas,
        context.locale,
      ),
    );

    descriptors.push(
      this.buildDescriptor(
        'search_help_center',
        this.searchHelpCenterTool,
        includeSchemas,
        context.locale,
      ),
    );

    descriptors.push(
      this.buildDescriptor(
        'extract_json_paths',
        this.extractJsonPathsTool,
        includeSchemas,
      ),
    );

    descriptors.push(
      this.buildDescriptor(
        'search_output',
        this.searchOutputTool,
        includeSchemas,
      ),
    );

    descriptors.push(
      this.buildDescriptor(
        'save_campaign',
        this.saveCampaignTool,
        includeSchemas,
        context.locale,
        { isDestructive: true },
      ),
    );

    const hasCodeInterpreterPermission =
      this.codeInterpreterService.isEnabled() &&
      (await this.settingPermissionsService.hasPermissionFlag({
        authContext: context.authContext,
        permissionFlag: PermissionFlagType.CODE_INTERPRETER_TOOL,
      }));

    if (hasCodeInterpreterPermission) {
      descriptors.push(
        this.buildDescriptor(
          'code_interpreter',
          this.codeInterpreterTool,
          includeSchemas,
          context.locale,
        ),
      );
    }

    return descriptors;
  }

  async execute({
    descriptor: { name: toolName },
    args,
    context,
  }: ToolProviderExecuteArgs): Promise<ToolOutput> {
    const tool = this.toolMap.get(toolName);

    if (!tool) {
      throw new Error(
        `Unknown action tool "${toolName}" (category: ${this.category})`,
      );
    }

    const connectedAccountCapability =
      CONNECTED_ACCOUNT_CAPABILITY_BY_TOOL_NAME[toolName];

    if (isDefined(connectedAccountCapability)) {
      const requestedConnectedAccountId = isNonEmptyString(
        args.connectedAccountId,
      )
        ? args.connectedAccountId
        : undefined;

      const connectedAccountId =
        await this.connectedAccountMetadataService.resolveToolConnectedAccountIdUsableByCaller(
          {
            workspaceId: context.workspaceId,
            userWorkspaceId: context.userWorkspaceId,
            connectedAccountId: requestedConnectedAccountId,
            capability: connectedAccountCapability,
          },
        );

      if (!isDefined(connectedAccountId)) {
        return {
          success: false,
          message: `Failed to execute ${toolName}`,
          error: isDefined(requestedConnectedAccountId)
            ? `No connected account found for id '${requestedConnectedAccountId}'`
            : 'No connected account available to the caller for this action',
        };
      }

      return this.executeTool({
        tool,
        args: { ...args, connectedAccountId },
        context,
      });
    }

    return this.executeTool({ tool, args, context });
  }

  private executeTool({
    tool,
    args,
    context,
  }: {
    tool: Tool;
    args: Record<string, unknown>;
    context: ToolContext;
  }): Promise<ToolOutput> {
    return tool.execute(args, {
      workspaceId: context.workspaceId,
      actorMetadata: context.actorMetadata,
      userId: context.userId,
      userWorkspaceId: context.userWorkspaceId,
      workspaceMemberId:
        isDefined(context.authContext) && isUserAuthContext(context.authContext)
          ? context.authContext.workspaceMemberId
          : undefined,
      agentId: context.agentId,
      threadId: context.threadId,
      outboundRequestSource: 'ai-http-tool',
      authContext: context.authContext,
      onCodeExecutionUpdate: context.onCodeExecutionUpdate,
    });
  }

  private buildDescriptor(
    toolId: string,
    tool: Tool,
    includeSchemas: boolean,
    locale?: ToolContext['locale'],
    {
      approval,
      isDestructive,
    }: { approval?: ToolApproval; isDestructive?: boolean } = {},
  ): ToolIndexEntry | ToolDescriptor {
    const labels: ActionToolLabel | undefined =
      ACTION_TOOL_LABELS[toolId as ActionToolId];

    return {
      name: toolId,
      label: isDefined(labels)
        ? translateToolLabel(labels.label, this.i18nService, locale)
        : humanizeToolName(toolId),
      description: tool.description,
      category: ToolCategory.ACTION,
      icon: labels?.icon ?? 'IconPlayerPlay',
      ...(includeSchemas && {
        inputSchema: toToolJsonSchema(tool.inputSchema as z.ZodType),
      }),
      executionRef: { kind: 'static', toolId },
      ...(isDefined(approval) && { approval }),
      ...(tool.isReadOnly && { isReadOnly: true }),
      ...(tool.isOpenWorld && { isOpenWorld: true }),
      ...(isDestructive && { isDestructive }),
    };
  }
}
