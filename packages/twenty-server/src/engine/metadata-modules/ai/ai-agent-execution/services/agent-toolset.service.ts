import { Injectable } from '@nestjs/common';

import { type ToolSet } from 'ai';
import {
  type AiDataPolicy,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  type ProposeToolCallToolInput,
  type ToolCategory,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { buildRecordToolSurface } from 'src/engine/core-modules/tool-provider/utils/build-record-tool-surface.util';
import {
  createExecuteToolTool,
  createLearnToolsTool,
  createLoadSkillTool,
  EXECUTE_TOOL_TOOL_NAME,
  LEARN_TOOLS_TOOL_NAME,
  LOAD_SKILL_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { parseGenericRecordToolCall } from 'src/engine/core-modules/tool-provider/utils/parse-generic-record-tool-call.util';
import { buildToolNotAvailableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-available-output.util';
import { findDatabaseCrudToolIndexEntry } from 'src/engine/core-modules/tool-provider/utils/find-database-crud-tool-index-entry.util';
import { resolveProposedToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/resolve-proposed-tool-call.util';
import { type ExplicitObjectGrants } from 'src/engine/core-modules/tool-provider/interfaces/explicit-object-grants.type';
import { createProposeToolCallTool } from 'src/engine/metadata-modules/ai/ai-agent-execution/tools/propose-tool-call.tool';
import { narrowDatabaseCrudCallToOneRecord } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/narrow-database-crud-call-to-one-record.util';
import { AiModelConfigService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-config.service';
import { type RegisteredAiModel } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { type NativeModelToolOptions } from 'src/engine/metadata-modules/ai/ai-models/types/native-model-tool-options.type';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';

export type AgentRegistryAccess =
  // the workspace assistant: every tool its member may use, checked against the registry on each call.
  // Records go through the generic record tools, which replace the per-object ones
  | {
      type: 'assistant';
      toolContext: ToolContext;
      excludedToolNames: ReadonlySet<string>;
      preloadedToolNames: string[];
    }
  // calls stay within the catalog shown when the turn started, so a tool added since is out of reach.
  // Per-object record tools are learned like any other tool
  | {
      type: 'catalog';
      toolContext: ToolContext;
      categories: readonly ToolCategory[];
      excludedToolNames: readonly string[];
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
  // only the pausing tools the caller can resume; propose_tool_call is added here as it needs the registry access
  pausingTools?: ToolSet;
  canProposeToolCalls?: boolean;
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

// the registry tools a proposed call may run
type RegistryReach = {
  toolContext: ToolContext;
  isToolAllowed: (toolName: string) => boolean;
  findCatalogEntry: (toolName: string) => Promise<ToolIndexEntry | undefined>;
};

type RegistryToolset = {
  directTools: ToolSet;
  metaTools: ToolSet;
  toolCatalog: ToolIndexEntry[];
  replacedRecordToolNames: ReadonlySet<string>;
  reach?: RegistryReach;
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
    pausingTools = {},
    canProposeToolCalls = false,
    extraTools = {},
  }: AgentToolsetInput): Promise<AgentToolset> {
    const registryToolset = await this.buildRegistryToolset(registryAccess);
    const { directTools, metaTools, toolCatalog, replacedRecordToolNames } =
      registryToolset;

    const offeredPausingTools: ToolSet = {
      ...pausingTools,
      ...(canProposeToolCalls && isDefined(registryToolset.reach)
        ? {
            [PROPOSE_TOOL_CALL_TOOL_NAME]: this.createProposeToolCallTool({
              toolCatalog,
              reach: registryToolset.reach,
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
      ...offeredPausingTools,
      ...extraTools,
    };

    return {
      tools: { ...sentTools, ...metaTools },
      toolCatalog,
      directToolNames: Object.keys(sentTools),
      offeredPausingToolNames: Object.keys(offeredPausingTools),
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
          style: 'generic',
          toolCatalog,
          toolRegistry: this.toolRegistry,
          context: toolContext,
          outputOptions: chatOutputOptions,
        });

        return this.buildCatalogToolset({
          toolContext,
          toolCatalog,
          isToolAllowed,
          directTools: {
            ...recordTools,
            ...(await this.toolRegistry.getToolsByName(
              preloadedToolNames.filter(isToolAllowed),
              toolContext,
              chatOutputOptions,
            )),
          },
          replacedRecordToolNames: replacedToolNames,
          shouldAddChatReferences: true,
          extraMetaTools: {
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
        });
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

        return this.buildCatalogToolset({
          toolContext,
          toolCatalog,
          isToolAllowed: (toolName) => catalogToolNames.has(toolName),
          shouldAddChatReferences: false,
        });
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

        return {
          directTools,
          metaTools: {},
          toolCatalog: [],
          replacedRecordToolNames: NO_TOOL_NAMES,
          reach: {
            toolContext,
            // the context lacks the explicit grants the tools were built with, so calls stay within them
            isToolAllowed: (toolName) =>
              Object.prototype.hasOwnProperty.call(directTools, toolName),
            findCatalogEntry: (toolName) =>
              this.toolRegistry.findCatalogEntry(toolName, toolContext),
          },
        };
      }
    }
  }

  // catalog tools are learned and run through learn_tools and execute_tool, except those sent directly
  private buildCatalogToolset({
    toolContext,
    toolCatalog,
    isToolAllowed,
    directTools = {},
    replacedRecordToolNames = NO_TOOL_NAMES,
    shouldAddChatReferences,
    extraMetaTools = {},
  }: {
    toolContext: ToolContext;
    toolCatalog: ToolIndexEntry[];
    isToolAllowed: (toolName: string) => boolean;
    directTools?: ToolSet;
    replacedRecordToolNames?: ReadonlySet<string>;
    shouldAddChatReferences: boolean;
    extraMetaTools?: ToolSet;
  }): RegistryToolset {
    const isLearnableToolAllowed = (toolName: string) =>
      isToolAllowed(toolName) && !replacedRecordToolNames.has(toolName);

    return {
      directTools,
      metaTools: {
        [LEARN_TOOLS_TOOL_NAME]: createLearnToolsTool(
          this.toolRegistry,
          toolContext,
          { isToolAllowed: isLearnableToolAllowed, spillLargeOutput: true },
        ),
        [EXECUTE_TOOL_TOOL_NAME]: createExecuteToolTool(
          this.toolRegistry,
          toolContext,
          {
            isToolAllowed: isLearnableToolAllowed,
            shouldAddChatReferences,
            compactOutput: true,
            spillLargeOutput: true,
          },
        ),
        ...extraMetaTools,
      },
      toolCatalog,
      replacedRecordToolNames,
      reach: {
        toolContext,
        isToolAllowed,
        findCatalogEntry: async (toolName) =>
          toolCatalog.find((entry) => entry.name === toolName),
      },
    };
  }

  private createProposeToolCallTool({
    toolCatalog,
    reach: { toolContext, isToolAllowed, findCatalogEntry },
  }: {
    toolCatalog: ToolIndexEntry[];
    reach: RegistryReach;
  }) {
    return createProposeToolCallTool({
      resolveProposal: async (proposedInput) => {
        const input = await this.resolveGenericRecordToolProposal({
          input: proposedInput,
          toolCatalog,
        });

        if ('error' in input) {
          return input;
        }

        return resolveProposedToolCall({
          input,
          findTool: async (toolName) =>
            isToolAllowed(toolName) ? findCatalogEntry(toolName) : undefined,
          executeTool: async ({ toolName, args }) =>
            isToolAllowed(toolName)
              ? this.toolRegistry.resolveAndExecute(toolName, args, toolContext)
              : buildToolNotAvailableOutput(toolName),
        });
      },
    });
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
}
