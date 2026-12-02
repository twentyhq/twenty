import { Injectable } from '@nestjs/common';

import { type ToolSet } from 'ai';
import {
  ASK_QUESTION_TOOL_NAME,
  type AiDataPolicy,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  type ProposeToolCallToolInput,
  REQUEST_FORM_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type RecordToolStyle } from 'src/engine/core-modules/tool-provider/types/record-tool-style.type';
import { buildRecordToolSurface } from 'src/engine/core-modules/tool-provider/utils/build-record-tool-surface.util';
import {
  createExecuteToolTool,
  EXECUTE_TOOL_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools/execute-tool.tool';
import {
  createLearnToolsTool,
  LEARN_TOOLS_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools/learn-tools.tool';
import {
  createLoadSkillTool,
  LOAD_SKILL_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools/load-skill.tool';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { parseGenericRecordToolCall } from 'src/engine/core-modules/tool-provider/utils/parse-generic-record-tool-call.util';
import { buildToolNotAvailableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-available-output.util';
import { findDatabaseCrudToolIndexEntry } from 'src/engine/core-modules/tool-provider/utils/find-database-crud-tool-index-entry.util';
import { resolveProposedToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/resolve-proposed-tool-call.util';
import { type ExplicitObjectGrants } from 'src/engine/core-modules/tool-provider/interfaces/explicit-object-grants.type';
import { createProposeToolCallTool } from 'src/engine/metadata-modules/ai/ai-agent-execution/tools/propose-tool-call.tool';
import { narrowDatabaseCrudCallToOneRecord } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/narrow-database-crud-call-to-one-record.util';
import { createAskQuestionTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/ask-question.tool';
import { createRequestFormTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/request-form.tool';
import { AiModelConfigService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-config.service';
import { type RegisteredAiModel } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { type NativeModelToolOptions } from 'src/engine/metadata-modules/ai/ai-models/types/native-model-tool-options.type';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';

export type AgentRegistryAccess =
  // the workspace assistant: every tool its member may use, checked against the registry on each call
  | {
      type: 'assistant';
      toolContext: ToolContext;
      excludedToolNames: ReadonlySet<string>;
      preloadedToolNames: string[];
      recordToolStyle: RecordToolStyle;
    }
  // calls stay within the catalog shown when the turn started, so a tool added since is out of reach
  | {
      type: 'catalog';
      toolContext: ToolContext;
      categories: readonly ToolCategory[];
      excludedToolNames: readonly string[];
      recordToolStyle: RecordToolStyle;
    }
  | {
      type: 'granted';
      toolContext: ToolContext;
      explicitObjectGrants: ExplicitObjectGrants;
      categories: readonly ToolCategory[];
      isToolOffered: (tool: ToolIndexEntry) => boolean;
    }
  | { type: 'none' };

export type AgentToolsetInput = {
  registryAccess: AgentRegistryAccess;
  registeredModel: RegisteredAiModel;
  aiDataPolicy: AiDataPolicy;
  nativeToolOptions: NativeModelToolOptions;
  canAskHumans: boolean;
  isWorkspaceSetupThread?: boolean;
  waitTools?: ToolSet;
  extraTools?: ToolSet;
};

export type AgentToolset = {
  tools: ToolSet;
  toolCatalog: ToolIndexEntry[];
  directToolNames: string[];
  offeredPausingToolNames: string[];
  // per-object record tools the generic record tools replace, empty where they are not offered
  replacedRecordToolNames: ReadonlySet<string>;
};

type RegistryToolset = {
  directTools: ToolSet;
  metaTools: ToolSet;
  toolCatalog: ToolIndexEntry[];
  isToolAllowed: (toolName: string) => boolean;
  replacedRecordToolNames: ReadonlySet<string>;
};

const NO_TOOL_NAMES: ReadonlySet<string> = new Set();

@Injectable()
export class AgentToolsetService {
  constructor(
    private readonly toolRegistry: ToolRegistryService,
    private readonly aiModelConfigService: AiModelConfigService,
    private readonly skillService: SkillService,
  ) {}

  async build({
    registryAccess,
    registeredModel,
    aiDataPolicy,
    nativeToolOptions,
    canAskHumans,
    isWorkspaceSetupThread = false,
    waitTools = {},
    extraTools = {},
  }: AgentToolsetInput): Promise<AgentToolset> {
    const {
      directTools,
      metaTools,
      toolCatalog,
      isToolAllowed,
      replacedRecordToolNames,
    } = await this.buildRegistryToolset(registryAccess);

    const resolveProposal = async (
      proposedInput: ProposeToolCallToolInput,
      toolContext: ToolContext,
    ) => {
      const input = await this.resolveGenericRecordToolProposal({
        input: proposedInput,
        toolCatalog,
      });

      if ('error' in input) {
        return input;
      }

      return resolveProposedToolCall({
        input,
        findTool: async (toolName) => {
          if (!isToolAllowed(toolName)) {
            return undefined;
          }

          return registryAccess.type === 'granted'
            ? this.toolRegistry.findCatalogEntry(toolName, toolContext)
            : toolCatalog.find((entry) => entry.name === toolName);
        },
        executeTool: async ({ toolName, args }) =>
          isToolAllowed(toolName)
            ? this.toolRegistry.resolveAndExecute(toolName, args, toolContext)
            : buildToolNotAvailableOutput(toolName),
      });
    };

    const pausingTools: ToolSet = {
      ...waitTools,
      ...(canAskHumans
        ? {
            [ASK_QUESTION_TOOL_NAME]: createAskQuestionTool({
              isWorkspaceSetupThread,
            }),
            [REQUEST_FORM_TOOL_NAME]: createRequestFormTool(),
          }
        : {}),
      ...(canAskHumans && registryAccess.type !== 'none'
        ? {
            [PROPOSE_TOOL_CALL_TOOL_NAME]: createProposeToolCallTool({
              resolveProposal: (input) =>
                resolveProposal(input, registryAccess.toolContext),
            }),
          }
        : {}),
    };

    const sentTools: ToolSet = {
      ...directTools,
      ...this.aiModelConfigService.getNativeModelTools({
        model: registeredModel,
        aiDataPolicy,
        options: nativeToolOptions,
      }),
      ...pausingTools,
      ...extraTools,
    };

    return {
      tools: { ...sentTools, ...metaTools },
      toolCatalog,
      directToolNames: Object.keys(sentTools),
      offeredPausingToolNames: Object.keys(pausingTools),
      replacedRecordToolNames,
    };
  }

  private async buildRegistryToolset(
    registryAccess: AgentRegistryAccess,
  ): Promise<RegistryToolset> {
    if (registryAccess.type === 'none') {
      return {
        directTools: {},
        metaTools: {},
        toolCatalog: [],
        isToolAllowed: () => false,
        replacedRecordToolNames: NO_TOOL_NAMES,
      };
    }

    const { toolContext } = registryAccess;
    const { workspaceId, userId, userWorkspaceId, locale } = toolContext;

    switch (registryAccess.type) {
      case 'assistant': {
        const { excludedToolNames, preloadedToolNames } = registryAccess;
        const toolCatalog = await this.toolRegistry.buildToolIndex(
          workspaceId,
          {
            userId,
            userWorkspaceId,
            locale,
            excludeTools: new Set(excludedToolNames),
            authContext: toolContext.authContext,
            application: toolContext.application,
          },
        );
        const isToolAllowed = (toolName: string) =>
          !excludedToolNames.has(toolName);
        const chatOutputOptions = {
          shouldAddChatReferences: true,
          compactOutput: true,
          spillLargeOutput: true,
        };
        const { recordTools, replacedToolNames } = buildRecordToolSurface({
          style: registryAccess.recordToolStyle,
          toolCatalog,
          toolRegistry: this.toolRegistry,
          context: toolContext,
          outputOptions: chatOutputOptions,
        });

        return {
          directTools: {
            ...recordTools,
            ...(await this.toolRegistry.getToolsByName(
              preloadedToolNames.filter(isToolAllowed),
              toolContext,
              chatOutputOptions,
            )),
          },
          metaTools: {
            ...this.buildMetaTools({
              toolContext,
              isToolAllowed: (toolName) =>
                isToolAllowed(toolName) && !replacedToolNames.has(toolName),
              shouldAddChatReferences: true,
            }),
            [LOAD_SKILL_TOOL_NAME]: createLoadSkillTool(
              (skillNames) =>
                this.skillService.findFlatSkillsByNames(
                  skillNames,
                  workspaceId,
                ),
              async () =>
                (await this.skillService.findAllFlatSkills(workspaceId)).map(
                  (skill) => skill.name,
                ),
            ),
          },
          toolCatalog,
          isToolAllowed,
          replacedRecordToolNames: replacedToolNames,
        };
      }
      case 'catalog': {
        const toolCatalog = await this.toolRegistry.buildToolIndex(
          workspaceId,
          {
            userId,
            userWorkspaceId,
            authContext: toolContext.authContext,
            application: toolContext.application,
            categories: [...registryAccess.categories],
            excludeTools: new Set(registryAccess.excludedToolNames),
          },
        );
        const catalogToolNames = new Set(
          toolCatalog.map((entry) => entry.name),
        );
        const isToolAllowed = (toolName: string) =>
          catalogToolNames.has(toolName);
        const { recordTools, replacedToolNames } = buildRecordToolSurface({
          style: registryAccess.recordToolStyle,
          toolCatalog,
          toolRegistry: this.toolRegistry,
          context: toolContext,
        });

        return {
          directTools: recordTools,
          metaTools: this.buildMetaTools({
            toolContext,
            isToolAllowed: (toolName) =>
              isToolAllowed(toolName) && !replacedToolNames.has(toolName),
            shouldAddChatReferences: false,
          }),
          toolCatalog,
          isToolAllowed,
          replacedRecordToolNames: replacedToolNames,
        };
      }
      case 'granted': {
        const directTools = await this.toolRegistry.getToolsByCategories(
          {
            ...toolContext,
            explicitObjectGrants: registryAccess.explicitObjectGrants,
          },
          {
            categories: [...registryAccess.categories],
            isToolOffered: registryAccess.isToolOffered,
          },
        );
        // the context lacks the explicit grants the tools were built with, so calls stay within them
        const isToolAllowed = (toolName: string) =>
          Object.prototype.hasOwnProperty.call(directTools, toolName);

        return {
          directTools,
          metaTools: {},
          toolCatalog: [],
          isToolAllowed,
          replacedRecordToolNames: NO_TOOL_NAMES,
        };
      }
    }
  }

  // TODO(@FelixMalfait): drop once approval templates are keyed by operation (twentyhq/core-team-issues#3229)
  private async resolveGenericRecordToolProposal({
    input,
    toolCatalog,
  }: {
    input: ProposeToolCallToolInput;
    toolCatalog: ToolIndexEntry[];
  }): Promise<ProposeToolCallToolInput | { error: string }> {
    const call = await parseGenericRecordToolCall({
      toolName: input.toolName,
      parameters: input.arguments,
    });

    if (!isDefined(call)) {
      return input;
    }

    if (!call.isValid) {
      return { error: call.output.error ?? call.output.message };
    }

    const { operation, args } = narrowDatabaseCrudCallToOneRecord(call);
    const lookup = findDatabaseCrudToolIndexEntry({
      toolIndex: toolCatalog,
      objectName: call.objectName,
      operation,
    });

    if (lookup.status !== 'found') {
      return {
        error: `Tool "${input.toolName}" cannot run on "${call.objectName}" here. Propose a tool you could call yourself.`,
      };
    }

    return { ...input, toolName: lookup.entry.name, arguments: args };
  }

  private buildMetaTools({
    toolContext,
    isToolAllowed,
    shouldAddChatReferences,
  }: {
    toolContext: ToolContext;
    isToolAllowed: (toolName: string) => boolean;
    shouldAddChatReferences: boolean;
  }): ToolSet {
    return {
      [LEARN_TOOLS_TOOL_NAME]: createLearnToolsTool(
        this.toolRegistry,
        toolContext,
        { isToolAllowed, spillLargeOutput: true },
      ),
      [EXECUTE_TOOL_TOOL_NAME]: createExecuteToolTool(
        this.toolRegistry,
        toolContext,
        {
          isToolAllowed,
          shouldAddChatReferences,
          compactOutput: true,
          spillLargeOutput: true,
        },
      ),
    };
  }
}
