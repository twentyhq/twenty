import { Injectable } from '@nestjs/common';

import { type ToolSet } from 'ai';
import {
  type AiDataPolicy,
  EXECUTE_TOOL_TOOL_NAME,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  type ProposeToolCallToolInput,
  type ToolCategory,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { MAX_INLINE_LEARN_TOOLS_OUTPUT_BYTES } from 'src/engine/core-modules/tool-provider/constants/max-inline-learn-tools-output-bytes.constant';
import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { buildRecordToolSurface } from 'src/engine/core-modules/tool-provider/utils/build-record-tool-surface.util';
import { createExecuteToolTool } from 'src/engine/core-modules/tool-provider/tools/execute-tool.tool';
import {
  createLearnToolsTool,
  LEARN_TOOLS_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools/learn-tools.tool';
import {
  createLoadSkillTool,
  LOAD_SKILL_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools/load-skill.tool';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type PermissionDeniedTool } from 'src/engine/core-modules/tool-provider/types/permission-denied-tool.type';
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
  // every tool the member may use, checked on each call; generic record tools replace the per-object ones
  | {
      type: 'assistant';
      toolContext: ToolContext;
      preloadedToolNames: string[];
    }
  // calls stay within the catalog shown when the turn started, so a tool added since is out of reach.
  // Per-object record tools are learned like any other tool
  | {
      type: 'catalog';
      toolContext: ToolContext;
      categories: readonly ToolCategory[];
    }
  | {
      type: 'granted';
      toolContext: ToolContext;
      explicitObjectGrants: ExplicitObjectGrants;
      categories: readonly ToolCategory[];
      isToolOffered: (tool: ToolIndexEntry) => boolean;
    }
  | {
      type: 'allowlisted';
      toolContext: ToolContext;
      toolCategories: readonly ToolCategory[];
      toolNames: readonly string[];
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
  permissionDeniedTools: PermissionDeniedTool[];
  directToolNames: string[];
  offeredPausingToolNames: string[];
  // per-object record tools the generic record tools replace, empty where they are not offered
  replacedRecordToolNames: ReadonlySet<string>;
};

type RegistryReach = {
  toolContext: ToolContext;
  isToolAllowed: (toolName: string) => boolean;
  findCatalogEntry: (toolName: string) => Promise<ToolIndexEntry | undefined>;
};

type RegistryToolset = {
  directTools: ToolSet;
  metaTools: ToolSet;
  toolCatalog: ToolIndexEntry[];
  permissionDeniedTools?: PermissionDeniedTool[];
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
    const {
      directTools,
      metaTools,
      toolCatalog,
      permissionDeniedTools = [],
      replacedRecordToolNames,
    } = registryToolset;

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
      permissionDeniedTools,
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
    const { workspaceId } = toolContext;

    switch (registryAccess.type) {
      case 'assistant': {
        const { toolCatalog, permissionDeniedTools } =
          await this.toolRegistry.getCatalogWithPermissionDeniedTools(
            toolContext,
          );
        const chatOutputOptions = {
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
          permissionDeniedTools,
          directTools: {
            ...recordTools,
            ...(await this.toolRegistry.getToolsByName(
              registryAccess.preloadedToolNames,
              toolContext,
              chatOutputOptions,
            )),
          },
          replacedRecordToolNames: replacedToolNames,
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
        const toolCatalog = await this.toolRegistry.getCatalog(toolContext, {
          categories: [...registryAccess.categories],
        });
        const catalogToolNames = new Set(
          toolCatalog.map((entry) => entry.name),
        );

        return this.buildCatalogToolset({
          toolContext,
          toolCatalog,
          isToolAllowed: (toolName) => catalogToolNames.has(toolName),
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
      case 'allowlisted':
        return {
          directTools: await this.toolRegistry.getToolsByName(
            [...registryAccess.toolNames],
            toolContext,
            { categories: [...registryAccess.toolCategories] },
          ),
          metaTools: {},
          toolCatalog: [],
          replacedRecordToolNames: NO_TOOL_NAMES,
        };
    }
  }

  private buildCatalogToolset({
    toolContext,
    toolCatalog,
    permissionDeniedTools = [],
    isToolAllowed = () => true,
    directTools = {},
    replacedRecordToolNames = NO_TOOL_NAMES,
    extraMetaTools = {},
  }: {
    toolContext: ToolContext;
    toolCatalog: ToolIndexEntry[];
    permissionDeniedTools?: PermissionDeniedTool[];
    // the registry already refuses tools in toolContext.excludedToolNames
    isToolAllowed?: (toolName: string) => boolean;
    directTools?: ToolSet;
    replacedRecordToolNames?: ReadonlySet<string>;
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
          {
            isToolAllowed: isLearnableToolAllowed,
            maxInlineOutputBytes: MAX_INLINE_LEARN_TOOLS_OUTPUT_BYTES,
          },
        ),
        [EXECUTE_TOOL_TOOL_NAME]: createExecuteToolTool(
          this.toolRegistry,
          toolContext,
          {
            isToolAllowed: isLearnableToolAllowed,
            compactOutput: true,
            spillLargeOutput: true,
          },
        ),
        ...extraMetaTools,
      },
      toolCatalog,
      permissionDeniedTools,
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
              : buildToolNotAvailableOutput({ toolName }),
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
