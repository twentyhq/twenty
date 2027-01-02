import { Injectable } from '@nestjs/common';

import { PermissionFlagType } from 'twenty-shared/constants';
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

import {
  humanizeToolName,
  type ToolApproval,
  ToolCategory,
} from 'twenty-shared/ai';
import { assertStrictToolInputSchemaOrThrow } from 'src/engine/core-modules/tool-provider/utils/assert-strict-tool-input-schema-or-throw.util';
import { buildToolInputJsonSchemaOrThrow } from 'src/engine/core-modules/tool-provider/utils/build-tool-input-json-schema-or-throw.util';
import { type ToolInputSchema } from 'src/engine/core-modules/tool-provider/types/tool-input-schema.type';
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
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { buildInvalidToolArgumentsOutput } from 'src/engine/core-modules/tool/utils/build-invalid-tool-arguments-output.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { SaveCampaignTool } from 'src/modules/emailing/tools/save-campaign-tool';

type ActionTool = {
  tool: Tool;
  permissionFlag?: PermissionFlagType;
  approval?: ToolApproval;
  isDestructive?: boolean;
};

@Injectable()
export class ActionToolProvider implements ToolProvider {
  readonly category = ToolCategory.ACTION;

  private readonly actionTools: Map<string, ActionTool>;
  private readonly inputJsonSchemaByToolName = new Map<string, object>();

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
    private readonly i18nService: I18nService,
  ) {
    this.actionTools = new Map<string, ActionTool>([
      [
        'http_request',
        {
          tool: this.httpTool,
          permissionFlag: PermissionFlagType.HTTP_REQUEST_TOOL,
          isDestructive: true,
        },
      ],
      [
        'send_email',
        {
          tool: this.sendEmailTool,
          permissionFlag: PermissionFlagType.SEND_EMAIL_TOOL,
          approval: EMAIL_TOOL_APPROVALS.send_email,
          isDestructive: true,
        },
      ],
      [
        'draft_email',
        {
          tool: this.draftEmailTool,
          permissionFlag: PermissionFlagType.SEND_EMAIL_TOOL,
          approval: EMAIL_TOOL_APPROVALS.draft_email,
        },
      ],
      [
        'list_connected_accounts',
        {
          tool: this.listConnectedAccountsTool,
          permissionFlag: PermissionFlagType.SEND_EMAIL_TOOL,
        },
      ],
      [
        'create_calendar_event',
        {
          tool: this.createCalendarEventTool,
          permissionFlag: PermissionFlagType.CREATE_CALENDAR_EVENT_TOOL,
          isDestructive: true,
        },
      ],
      [
        'create_file_upload',
        {
          tool: this.createFileUploadTool,
          permissionFlag: PermissionFlagType.UPLOAD_FILE,
        },
      ],
      [
        'complete_file_upload',
        {
          tool: this.completeFileUploadTool,
          permissionFlag: PermissionFlagType.UPLOAD_FILE,
        },
      ],
      ['read_file', { tool: this.readFileTool }],
      ['search_help_center', { tool: this.searchHelpCenterTool }],
      ['extract_json_paths', { tool: this.extractJsonPathsTool }],
      ['search_output', { tool: this.searchOutputTool }],
      ['save_campaign', { tool: this.saveCampaignTool, isDestructive: true }],
      [
        'code_interpreter',
        {
          tool: this.codeInterpreterTool,
          permissionFlag: PermissionFlagType.CODE_INTERPRETER_TOOL,
        },
      ],
    ]);

    for (const [toolName, { tool }] of this.actionTools) {
      assertStrictToolInputSchemaOrThrow({
        toolName,
        inputSchema: tool.inputSchema,
      });
      this.inputJsonSchemaByToolName.set(
        toolName,
        buildToolInputJsonSchemaOrThrow({
          toolName,
          inputSchema: tool.inputSchema as ToolInputSchema,
        }),
      );
    }
  }

  async isAvailable(_context: ToolContext): Promise<boolean> {
    return true;
  }

  canProvideTool(toolName: string): boolean {
    return this.actionTools.has(toolName);
  }

  async generateDescriptors(
    context: ToolContext,
    options?: GenerateDescriptorOptions,
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const includeSchemas = options?.includeSchemas ?? true;
    const toolNames = options?.toolNames;
    const actionTools = [...this.actionTools].filter(
      ([toolName]) =>
        (!isDefined(toolNames) || toolNames.has(toolName)) &&
        (toolName !== 'code_interpreter' ||
          this.codeInterpreterService.isEnabled()),
    );
    const grantedPermissionFlags = await this.getGrantedPermissionFlags({
      permissionFlags: actionTools
        .map(([, { permissionFlag }]) => permissionFlag)
        .filter(isDefined),
      context,
    });

    return actionTools
      .filter(
        ([, { permissionFlag }]) =>
          !isDefined(permissionFlag) ||
          grantedPermissionFlags.has(permissionFlag),
      )
      .map(([toolName, actionTool]) =>
        this.buildDescriptor({
          toolName,
          actionTool,
          includeSchemas,
          locale: context.locale,
        }),
      );
  }

  private async getGrantedPermissionFlags({
    permissionFlags,
    context,
  }: {
    permissionFlags: PermissionFlagType[];
    context: ToolContext;
  }): Promise<Set<PermissionFlagType>> {
    const grantedPermissionFlags = new Set<PermissionFlagType>();

    for (const permissionFlag of new Set(permissionFlags)) {
      if (
        await this.settingPermissionsService.hasPermissionFlag({
          authContext: context.authContext,
          permissionFlag,
        })
      ) {
        grantedPermissionFlags.add(permissionFlag);
      }
    }

    return grantedPermissionFlags;
  }

  async execute({
    descriptor: { name: toolName },
    args,
    context,
  }: ToolProviderExecuteArgs): Promise<ToolOutput> {
    const tool = this.actionTools.get(toolName)?.tool;

    if (!tool) {
      throw new Error(
        `Unknown action tool "${toolName}" (category: ${this.category})`,
      );
    }

    const parsedInput = await (tool.inputSchema as z.ZodType).safeParseAsync(
      args,
    );

    if (!parsedInput.success) {
      return buildInvalidToolArgumentsOutput({
        toolName,
        error: parsedInput.error,
      });
    }

    return tool.execute(parsedInput.data as ToolInput, {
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

  private buildDescriptor({
    toolName,
    actionTool: { tool, approval, isDestructive },
    includeSchemas,
    locale,
  }: {
    toolName: string;
    actionTool: ActionTool;
    includeSchemas: boolean;
    locale: ToolContext['locale'];
  }): ToolIndexEntry | ToolDescriptor {
    const labels: ActionToolLabel | undefined =
      ACTION_TOOL_LABELS[toolName as ActionToolId];

    return {
      name: toolName,
      label: isDefined(labels)
        ? translateToolLabel(labels.label, this.i18nService, locale)
        : humanizeToolName(toolName),
      description: tool.description,
      category: ToolCategory.ACTION,
      icon: labels?.icon ?? 'IconPlayerPlay',
      ...(includeSchemas && {
        inputSchema: this.inputJsonSchemaByToolName.get(toolName),
      }),
      executionRef: { kind: 'static', toolId: toolName },
      ...(isDefined(approval) && { approval }),
      ...(tool.isReadOnly && { isReadOnly: true }),
      ...(tool.isOpenWorld && { isOpenWorld: true }),
      ...(isDestructive && { isDestructive }),
    };
  }
}
