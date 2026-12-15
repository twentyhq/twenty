import { resolveToolCallAlias } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-call-alias.util';
import { Injectable } from '@nestjs/common';

import { type McpUiToolMeta } from '@modelcontextprotocol/ext-apps';
import {
  type CallToolRequest,
  type CallToolResult,
  type InputRequiredResult,
  type ListToolsResult,
  createMcpHandler,
  ProtocolError,
  ProtocolErrorCode,
  Server,
  type ServerContext,
} from '@modelcontextprotocol/server';
import {
  GetSkillRequestParamsSchema,
  ListSkillsRequestParamsSchema,
} from '@modelcontextprotocol/core/ext/skills';
import {
  SKILLS_GET_METHOD,
  SKILLS_LIST_METHOD,
} from '@modelcontextprotocol/server/ext/skills';
import * as Sentry from '@sentry/node';
import {
  EXECUTE_TOOL_TOOL_NAME,
  GENERIC_RECORD_TOOL_OPERATION_BY_NAME,
  PREVIEW_FRONT_COMPONENT_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';
import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { MCP_EXCLUDED_TOOL_NAMES } from 'src/engine/api/mcp/constants/mcp-excluded-tool-names.constant';
import { MCP_GENERIC_MODE_LISTED_TOOL_CATEGORIES } from 'src/engine/api/mcp/constants/mcp-generic-mode-listed-tool-categories.constant';
import { MCP_METHODS_RETURNING_INSTRUCTIONS } from 'src/engine/api/mcp/constants/mcp-methods-returning-instructions.constant';
import { MCP_MODERN_PROTOCOL_VERSION } from 'src/engine/api/mcp/constants/mcp-modern-protocol-version.constant';
import { MCP_PRIVATE_RESULT_CACHE_HINT } from 'src/engine/api/mcp/constants/mcp-private-result-cache-hint.constant';
import { MCP_RESULT_CACHE_HINTS } from 'src/engine/api/mcp/constants/mcp-result-cache-hints.constant';
import { MCP_SERVER_CAPABILITIES } from 'src/engine/api/mcp/constants/mcp-server-capabilities.constant';
import { MCP_PROGRESS_NOTIFICATION_METHOD } from 'src/engine/api/mcp/constants/mcp-progress-notification.constant';
import { MCP_SERVER_INFO } from 'src/engine/api/mcp/constants/mcp-server-info.constant';
import { MCP_SKILL_RESOURCE_URI_PREFIX } from 'src/engine/api/mcp/constants/mcp-skill-resource-uri-prefix.constant';
import {
  McpException,
  McpExceptionCode,
} from 'src/engine/api/mcp/exceptions/mcp.exception';
import { McpAppService } from 'src/engine/api/mcp/services/mcp-app.service';
import { McpInstructionBuilderService } from 'src/engine/api/mcp/services/mcp-instruction-builder.service';
import { McpSkillService } from 'src/engine/api/mcp/services/mcp-skill.service';
import { McpToolExecutorService } from 'src/engine/api/mcp/services/mcp-tool-executor.service';
import { createGenericRecordTools } from 'src/engine/core-modules/tool-provider/tools/generic-record-tools.tool';
import {
  createGetWorkspaceSchemaTool,
  GET_WORKSPACE_SCHEMA_TOOL_NAME,
} from 'src/engine/api/mcp/tools/get-workspace-schema.tool';
import {
  createListSkillsTool,
  LIST_SKILLS_TOOL_NAME,
} from 'src/engine/api/mcp/tools/list-skills.tool';
import { type McpAnnotatedTool } from 'src/engine/api/mcp/types/mcp-annotated-tool.type';
import { type McpCoreQueryContext } from 'src/engine/api/mcp/types/mcp-core-query-context.type';
import { type McpToolSet } from 'src/engine/api/mcp/types/mcp-tool-set.type';
import { callFrontComponentPreview } from 'src/engine/api/mcp/utils/call-front-component-preview.util';
import { resolveToolName } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name.util';
import { buildJsonRpcError } from 'src/engine/api/mcp/utils/build-json-rpc-error.util';
import { getMcpToolAnnotations } from 'src/engine/api/mcp/utils/get-mcp-tool-annotations.util';
import { DATABASE_CRUD_TOOL_SPECS } from 'src/engine/core-modules/tool-provider/constants/database-crud-tool-specs.constant';
import { GENERIC_RECORD_TOOL_FACTORIES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-factories.constant';
import { GENERIC_RECORD_TOOL_NAME_BY_OPERATION } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-name-by-operation.constant';
import { type FlatApiKey } from 'src/engine/core-modules/api-key/types/flat-api-key.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { COMMON_PRELOAD_TOOLS } from 'src/engine/core-modules/tool-provider/constants/common-preload-tools.const';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import {
  createLearnToolsTool,
  LEARN_TOOLS_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools/learn-tools.tool';
import { createExecuteToolTool } from 'src/engine/core-modules/tool-provider/tools/execute-tool.tool';
import {
  createGetToolCatalogTool,
  GET_TOOL_CATALOG_TOOL_NAME,
} from 'src/engine/api/mcp/tools/get-tool-catalog.tool';
import {
  createLoadSkillTool,
  LOAD_SKILL_TOOL_NAME,
} from 'src/engine/core-modules/tool-provider/tools/load-skill.tool';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { WorkspaceSchemaCardService } from 'src/engine/core-modules/tool-provider/services/workspace-schema-card.service';
import { buildWorkspaceSchemaCard } from 'src/engine/core-modules/tool-provider/utils/build-workspace-schema-card.util';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { SKILL_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/skill/constants/skill-read-access-policy.constant';
import { AccessPolicyService } from 'src/engine/guards/access-policy/access-policy.service';
import { handleException } from 'src/engine/utils/global-exception-handler.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const READ_ONLY_TOOL_ANNOTATIONS = getMcpToolAnnotations({ isReadOnly: true });

@Injectable()
export class McpProtocolService {
  constructor(
    private readonly toolRegistry: ToolRegistryService,
    private readonly mcpToolExecutorService: McpToolExecutorService,
    private readonly skillService: SkillService,
    private readonly mcpInstructionBuilderService: McpInstructionBuilderService,
    private readonly workspaceSchemaCardService: WorkspaceSchemaCardService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly mcpAppService: McpAppService,
    private readonly mcpSkillService: McpSkillService,
    private readonly accessPolicyService: AccessPolicyService,
  ) {}

  private async buildActorMetadata(
    workspaceId: string,
    userId?: string,
    apiKey?: FlatApiKey,
  ): Promise<ActorMetadata> {
    let actorMetadata: ActorMetadata = {
      source: FieldActorSource.AGENT,
      workspaceMemberId: null,
      name: 'Agent',
      context: {},
    };

    if (isDefined(apiKey)) {
      actorMetadata = {
        source: FieldActorSource.AGENT,
        workspaceMemberId: null,
        name: apiKey.name,
        context: {},
      };
    } else if (isDefined(userId)) {
      const { flatWorkspaceMemberMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatWorkspaceMemberMaps',
        ]);
      const workspaceMemberId = flatWorkspaceMemberMaps.idByUserId[userId];
      const workspaceMember = isDefined(workspaceMemberId)
        ? flatWorkspaceMemberMaps.byId[workspaceMemberId]
        : undefined;

      if (isDefined(workspaceMember)) {
        actorMetadata = {
          source: FieldActorSource.AGENT,
          workspaceMemberId: workspaceMember.id,
          name:
            `${workspaceMember.name?.firstName ?? ''} ${workspaceMember.name?.lastName ?? ''}`.trim() ||
            'Agent',
          context: {},
        };
      }
    }

    return actorMetadata;
  }

  private async buildMcpToolSet(
    workspace: FlatWorkspace,
    options?: {
      authContext?: WorkspaceAuthContext;
      userId?: string;
      userWorkspaceId?: string;
      apiKey?: FlatApiKey;
      application?: FlatApplication;
      agentId?: string;
    },
  ): Promise<{ toolSet: McpToolSet; toolContext: ToolContext }> {
    const actorMetadata = await this.buildActorMetadata(
      workspace.id,
      options?.userId,
      options?.apiKey,
    );

    const toolContext: ToolContext = {
      workspaceId: workspace.id,
      authContext: options?.authContext,
      application: options?.application,
      userId: options?.userId,
      userWorkspaceId: options?.userWorkspaceId,
      agentId: options?.agentId,
      actorMetadata,
      excludedToolNames: MCP_EXCLUDED_TOOL_NAMES,
      isMcpClientCall: true,
    };

    const preloadedTools = await this.annotateRegistryTools({
      descriptors: await this.toolRegistry.getDescriptorsByName({
        names: COMMON_PRELOAD_TOOLS,
        context: toolContext,
      }),
      toolContext,
    });

    const toolSet: McpToolSet = {
      ...preloadedTools,
      [GET_TOOL_CATALOG_TOOL_NAME]: {
        ...createGetToolCatalogTool(this.toolRegistry, toolContext),
        annotations: READ_ONLY_TOOL_ANNOTATIONS,
      },
      [EXECUTE_TOOL_TOOL_NAME]: {
        ...createExecuteToolTool(this.toolRegistry, toolContext),
        // Can run any tool, deletes and sends included
        annotations: getMcpToolAnnotations({
          isDestructive: true,
          isOpenWorld: true,
        }),
      },
      [LOAD_SKILL_TOOL_NAME]: {
        ...createLoadSkillTool(
          (names) =>
            this.skillService.findFlatSkillsByNames(names, workspace.id),
          async () => {
            const allSkills = await this.skillService.findAllFlatSkills(
              workspace.id,
            );

            return allSkills.map((skill) => skill.name);
          },
        ),
        annotations: READ_ONLY_TOOL_ANNOTATIONS,
      },
      [GET_WORKSPACE_SCHEMA_TOOL_NAME]: {
        ...createGetWorkspaceSchemaTool(async () =>
          buildWorkspaceSchemaCard(
            await this.workspaceSchemaCardService.findQueryableObjects({
              workspaceId: workspace.id,
              authContext: options?.authContext,
              toolCatalog: await this.toolRegistry.getCatalog(toolContext, {
                categories: [ToolCategory.DATABASE_CRUD],
              }),
            }),
          ),
        ),
        annotations: READ_ONLY_TOOL_ANNOTATIONS,
      },
      [LIST_SKILLS_TOOL_NAME]: {
        ...createListSkillsTool({
          skillService: this.skillService,
          context: toolContext,
          canReadInactiveSkills: async () => {
            const { status } =
              await this.accessPolicyService.evaluateToolAccessPolicy({
                accessPolicy: SKILL_READ_ACCESS_POLICY,
                authContext: toolContext.authContext,
                featureFlagsMap: (
                  await this.workspaceCacheService.getOrRecompute(
                    workspace.id,
                    ['featureFlagsMap'],
                  )
                ).featureFlagsMap,
              });

            return status === 'satisfied';
          },
        }),
        annotations: READ_ONLY_TOOL_ANNOTATIONS,
      },
      [LEARN_TOOLS_TOOL_NAME]: {
        ...createLearnToolsTool(this.toolRegistry, toolContext),
        annotations: READ_ONLY_TOOL_ANNOTATIONS,
      },
      ...(await this.mcpAppService.buildSessionToolSet(toolContext)),
    };

    return { toolSet, toolContext };
  }

  async handleRequest({
    request,
    parsedBody,
    method,
    context,
  }: {
    request: Request;
    parsedBody: unknown;
    method: string | undefined;
    context: McpCoreQueryContext;
  }): Promise<Response> {
    // The server is built from the caller's auth context, so each request gets its own handler
    const handler = createMcpHandler(() =>
      this.buildServer({ context, method }),
    );

    return handler.fetch(request, { parsedBody });
  }

  private async buildServer({
    context,
    method,
  }: {
    context: McpCoreQueryContext;
    method: string | undefined;
  }): Promise<Server> {
    const shouldBuildInstructions =
      isDefined(method) &&
      MCP_METHODS_RETURNING_INSTRUCTIONS.includes(method) &&
      context.authContext.type !== 'pendingActivationUser';

    const server = new Server(MCP_SERVER_INFO, {
      capabilities: MCP_SERVER_CAPABILITIES,
      cacheHints: MCP_RESULT_CACHE_HINTS,
      instructions: shouldBuildInstructions
        ? await this.buildInstructions(context)
        : undefined,
    });

    server.setRequestHandler('tools/list', () =>
      this.runWorkspaceMemberRequest({
        context,
        handleRequest: () => this.handleToolsList(context),
      }),
    );
    server.setRequestHandler('tools/call', (request, serverContext) =>
      this.runWorkspaceMemberRequest({
        context,
        handleRequest: () =>
          this.handleToolsCall({ request, serverContext, context }),
      }),
    );
    server.setRequestHandler('resources/list', () =>
      this.runWorkspaceMemberRequest({
        context,
        handleRequest: async () => ({
          resources: await this.mcpSkillService.listSkillResources(
            context.workspace.id,
          ),
        }),
      }),
    );
    server.setRequestHandler('resources/templates/list', () =>
      this.mcpAppService.listResourceTemplates(context.workspace.id),
    );
    server.setRequestHandler('resources/read', (request) =>
      this.runWorkspaceMemberRequest({
        context,
        handleRequest: () => {
          if (request.params.uri.startsWith(MCP_SKILL_RESOURCE_URI_PREFIX)) {
            return this.mcpSkillService.readSkillFile({
              uri: request.params.uri,
              workspaceId: context.workspace.id,
            });
          }

          return this.mcpAppService.readResource({
            uri: request.params.uri,
            context,
          });
        },
      }),
    );
    server.setRequestHandler(
      SKILLS_LIST_METHOD,
      { params: ListSkillsRequestParamsSchema },
      () =>
        this.runWorkspaceMemberRequest({
          context,
          handleRequest: async () => ({
            skills: await this.mcpSkillService.listSkills(context.workspace.id),
            ...this.buildExtensionCacheFields(server),
          }),
        }),
    );
    server.setRequestHandler(
      SKILLS_GET_METHOD,
      { params: GetSkillRequestParamsSchema },
      ({ uri }) =>
        this.runWorkspaceMemberRequest({
          context,
          handleRequest: async () => {
            const skill = await this.mcpSkillService.findSkill({
              uri,
              workspaceId: context.workspace.id,
            });

            if (!isDefined(skill)) {
              throw new ProtocolError(
                ProtocolErrorCode.InvalidParams,
                `No skill is served at ${uri}`,
              );
            }

            return { skill, ...this.buildExtensionCacheFields(server) };
          },
        }),
    );
    server.setRequestHandler('prompts/list', async () => ({ prompts: [] }));

    return server;
  }

  // The SDK fills ttlMs and cacheScope for core methods only, so extension results carry their own
  private buildExtensionCacheFields(server: Server) {
    return server.getNegotiatedProtocolVersion() === MCP_MODERN_PROTOCOL_VERSION
      ? MCP_PRIVATE_RESULT_CACHE_HINT
      : {};
  }

  private async runWorkspaceMemberRequest<TResult>({
    context,
    handleRequest,
  }: {
    context: McpCoreQueryContext;
    handleRequest: () => Promise<TResult>;
  }): Promise<TResult> {
    try {
      // Tools and front components act as a workspace member, so a user still onboarding is refused upfront
      if (context.authContext.type === 'pendingActivationUser') {
        throw new McpException(
          'Finish signing up before using MCP',
          McpExceptionCode.FORBIDDEN,
        );
      }

      return await handleRequest();
    } catch (error) {
      if (error instanceof ProtocolError) {
        throw error;
      }

      const exception = this.reportException({ context, error });

      // The SDK would send any other error's message as is, internal details included
      const { code, message } = buildJsonRpcError(exception);

      throw new ProtocolError(code, message);
    }
  }

  // The SDK answers a failed server build with a generic error, so only reporting is needed here
  private async buildInstructions(
    context: McpCoreQueryContext,
  ): Promise<string> {
    try {
      return await this.mcpInstructionBuilderService.buildInstructions({
        workspaceId: context.workspace.id,
        authContext: context.authContext,
        toolMode: context.toolMode,
      });
    } catch (error) {
      throw this.reportException({ context, error });
    }
  }

  private reportException({
    context,
    error,
  }: {
    context: McpCoreQueryContext;
    error: unknown;
  }): Error {
    const exception = error instanceof Error ? error : new Error(String(error));

    handleException({
      exception,
      exceptionHandlerService: this.exceptionHandlerService,
      user: isDefined(context.userId) ? { id: context.userId } : undefined,
      workspace: { id: context.workspace.id },
    });

    return exception;
  }

  private async handleToolsList(
    context: McpCoreQueryContext,
  ): Promise<ListToolsResult> {
    const { toolSet, toolContext } = await this.resolveMcpToolSet(context);

    if (context.toolMode === 'meta') {
      return this.mcpToolExecutorService.handleToolsListing(toolSet);
    }

    // Directory reviews (ChatGPT) refuse a generic executor; still callable for clients that listed it
    const {
      [GET_TOOL_CATALOG_TOOL_NAME]: _getToolCatalogTool,
      [LEARN_TOOLS_TOOL_NAME]: _learnToolsTool,
      [EXECUTE_TOOL_TOOL_NAME]: _executeToolTool,
      ...nativeTools
    } = toolSet;

    if (context.toolMode === 'direct') {
      return this.mcpToolExecutorService.handleToolsListing({
        ...(await this.listRegistryTools({ toolContext })),
        ...nativeTools,
      });
    }

    const [registryTools, mcpAppTools] = await Promise.all([
      this.listRegistryTools({
        toolContext,
        categories: MCP_GENERIC_MODE_LISTED_TOOL_CATEGORIES,
      }),
      this.listMcpAppTools(toolContext),
    ]);

    return this.mcpToolExecutorService.handleToolsListing({
      ...registryTools,
      ...mcpAppTools,
      ...nativeTools,
    });
  }

  // Hosts only render a view for a tool they listed, so workspace-specific tools that display one are listed anyway
  private async listMcpAppTools(toolContext: ToolContext): Promise<McpToolSet> {
    if (!(await this.mcpAppService.canDisplayViews(toolContext))) {
      return {};
    }

    const logicFunctionTools = await this.toolRegistry.getCatalog(toolContext, {
      includeSchemas: true,
      categories: [ToolCategory.LOGIC_FUNCTION],
    });

    const annotatedTools = await this.annotateRegistryTools({
      descriptors: logicFunctionTools.filter((descriptor) =>
        isDefined(descriptor.frontComponentId),
      ),
      toolContext,
    });

    return Object.fromEntries(
      Object.entries(annotatedTools).filter(([, tool]) =>
        isDefined(tool._meta?.ui.resourceUri),
      ),
    );
  }

  private async handleToolsCall({
    request,
    serverContext,
    context,
  }: {
    request: CallToolRequest;
    serverContext: ServerContext;
    context: McpCoreQueryContext;
  }): Promise<CallToolResult | InputRequiredResult> {
    const { name: requestedToolName, arguments: requestedToolArguments } =
      request.params;
    const progressToken = request.params._meta?.progressToken;

    const { toolSet, toolContext } = await this.resolveMcpToolSet(context);

    const { toolName, toolArguments } = isDefined(toolSet[requestedToolName])
      ? { toolName: requestedToolName, toolArguments: requestedToolArguments }
      : resolveToolCallAlias({
          toolName: requestedToolName,
          toolArguments: requestedToolArguments ?? {},
        });

    const call =
      context.toolMode === 'meta' || isDefined(toolSet[toolName])
        ? { toolName, toolArguments, uiMeta: toolSet[toolName]?._meta?.ui }
        : await this.resolveUnlistedToolCall({
            toolName,
            toolArguments: toolArguments ?? {},
            toolSet,
            toolContext,
          });

    const execute = (includeStructuredContent = false) =>
      this.mcpToolExecutorService.handleToolCall({
        includeStructuredContent,
        toolSet,
        workspaceId: context.workspace.id,
        ...call,
        notifyToolCallStarted: isDefined(progressToken)
          ? () =>
              serverContext.mcpReq.notify({
                method: MCP_PROGRESS_NOTIFICATION_METHOD,
                params: { progressToken, progress: 0, total: 1 },
              })
          : undefined,
      });

    if (
      resolveToolName({
        toolName: call.toolName,
        input: call.toolArguments,
      }) !== PREVIEW_FRONT_COMPONENT_TOOL_NAME
    ) {
      return execute();
    }

    return callFrontComponentPreview({
      request: serverContext.mcpReq,
      execute,
      readDraft: (draftId) =>
        this.toolRegistry.resolveAndExecute(
          'get_front_component_draft',
          { draftId },
          toolContext,
        ),
    });
  }

  private async resolveMcpToolSet(context: McpCoreQueryContext) {
    const { toolSet, toolContext } = await Sentry.startSpan(
      { name: 'mcp build tool set', op: 'mcp.tools', onlyIfParent: true },
      () =>
        this.buildMcpToolSet(context.workspace, {
          authContext: context.authContext,
          application: context.application,
          userId: context.userId,
          userWorkspaceId: context.userWorkspaceId,
          apiKey: context.apiKey,
          agentId: context.agentId,
        }),
    );

    if (context.toolMode !== 'generic') {
      return { toolSet, toolContext };
    }

    const genericRecordToolSet = createGenericRecordTools({
      toolRegistry: this.toolRegistry,
      context: toolContext,
    });
    const genericRecordTools = GENERIC_RECORD_TOOL_FACTORIES.map(
      ({ name }): [string, McpAnnotatedTool] => [
        name,
        {
          ...genericRecordToolSet[name],
          annotations: getMcpToolAnnotations(
            DATABASE_CRUD_TOOL_SPECS[
              GENERIC_RECORD_TOOL_OPERATION_BY_NAME[name]
            ],
          ),
        },
      ],
    );

    return {
      toolSet: { ...Object.fromEntries(genericRecordTools), ...toolSet },
      toolContext,
    };
  }

  // Keeps names from skills, prompts and earlier tools/list snapshots working when they are not listed
  private async resolveUnlistedToolCall({
    toolName,
    toolArguments,
    toolSet,
    toolContext,
  }: {
    toolName: string;
    toolArguments: Record<string, unknown>;
    toolSet: McpToolSet;
    toolContext: ToolContext;
  }): Promise<{
    toolName: string;
    toolArguments: Record<string, unknown>;
    uiMeta?: McpUiToolMeta;
  }> {
    const catalogEntry = await this.toolRegistry.findCatalogEntry(
      toolName,
      toolContext,
    );
    const executionRef = catalogEntry?.executionRef;
    const genericRecordToolName =
      executionRef?.kind === 'database_crud'
        ? GENERIC_RECORD_TOOL_NAME_BY_OPERATION[executionRef.operation]
        : undefined;

    if (
      executionRef?.kind === 'database_crud' &&
      isDefined(genericRecordToolName) &&
      isDefined(toolSet[genericRecordToolName])
    ) {
      return {
        toolName: genericRecordToolName,
        toolArguments: {
          ...toolArguments,
          objectName: executionRef.objectNameSingular,
        },
      };
    }

    const toolMeta = await this.mcpAppService.buildToolMeta({
      frontComponentId: catalogEntry?.frontComponentId,
      toolContext,
    });

    return {
      toolName: EXECUTE_TOOL_TOOL_NAME,
      toolArguments: { toolName, arguments: toolArguments },
      uiMeta: toolMeta?.ui,
    };
  }

  private listRegistryTools({
    toolContext,
    categories,
  }: {
    toolContext: ToolContext;
    categories?: ToolCategory[];
  }): Promise<McpToolSet> {
    return Sentry.startSpan(
      { name: 'mcp list registry tools', op: 'mcp.tools', onlyIfParent: true },
      async () =>
        this.annotateRegistryTools({
          descriptors: await this.toolRegistry.getCatalog(toolContext, {
            includeSchemas: true,
            categories,
          }),
          toolContext,
        }),
    );
  }

  private async annotateRegistryTools({
    descriptors,
    toolContext,
  }: {
    descriptors: ToolDescriptor[];
    toolContext: ToolContext;
  }): Promise<McpToolSet> {
    const registryTools = this.toolRegistry.hydrateToolSet(
      descriptors,
      toolContext,
    );

    return Object.fromEntries(
      await Promise.all(
        descriptors.map(
          async (descriptor): Promise<[string, McpAnnotatedTool]> => [
            descriptor.name,
            {
              ...registryTools[descriptor.name],
              title: descriptor.label,
              annotations: getMcpToolAnnotations(descriptor),
              _meta: await this.mcpAppService.buildToolMeta({
                frontComponentId: descriptor.frontComponentId,
                toolContext,
              }),
            },
          ],
        ),
      ),
    );
  }
}
