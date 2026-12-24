import { Injectable } from '@nestjs/common';

import {
  isDestructiveMcpServerTool,
  PROPOSE_TOOL_CALL_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import {
  type ToolProvider,
  type ToolProviderExecuteArgs,
} from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { buildMcpToolTargets } from 'src/engine/core-modules/tool-provider/utils/build-mcp-tool-targets.util';
import { fromMcpToolTargetToToolIndexEntry } from 'src/engine/core-modules/tool-provider/utils/from-mcp-tool-target-to-tool-index-entry.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatMcpServer } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server.type';
import { McpServerClientService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-client.service';
import { McpServerToolCallService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-call.service';
import { McpServerToolSyncService } from 'src/engine/metadata-modules/mcp-server/services/mcp-server-tool-sync.service';
import { isMcpServerDueForToolSync } from 'src/engine/metadata-modules/mcp-server/utils/is-mcp-server-due-for-tool-sync.util';

const CATALOG_TOOL_SYNC_TIMEOUT_MS = 5_000;

@Injectable()
export class McpToolProvider implements ToolProvider {
  readonly category = ToolCategory.MCP;

  constructor(
    private readonly featureFlagService: FeatureFlagService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly mcpServerClientService: McpServerClientService,
    private readonly mcpServerToolSyncService: McpServerToolSyncService,
    private readonly mcpServerToolCallService: McpServerToolCallService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {}

  async isAvailable(context: ToolContext): Promise<boolean> {
    return this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
      context.workspaceId,
    );
  }

  async generateDescriptors(
    context: ToolContext,
    options?: GenerateDescriptorOptions,
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    const includeSchemas = options?.includeSchemas ?? true;
    const mcpServers = await this.findReachableMcpServers(context);
    const hasSyncedAny = await this.syncServersDueForToolSync({
      mcpServers,
      userWorkspaceId: context.userWorkspaceId,
    });
    const upToDateMcpServers = hasSyncedAny
      ? await this.findReachableMcpServers(context)
      : mcpServers;

    return buildMcpToolTargets(upToDateMcpServers).map((target) => {
      const indexEntry = fromMcpToolTargetToToolIndexEntry(target);

      return includeSchemas
        ? { ...indexEntry, inputSchema: target.tool.inputSchema }
        : indexEntry;
    });
  }

  async execute({
    descriptor: { name: toolName, executionRef },
    args: toolArguments,
    context,
  }: ToolProviderExecuteArgs): Promise<ToolOutput> {
    if (executionRef.kind !== 'mcp_server_tool') {
      throw new Error(`Expected an MCP server tool ref (tool: ${toolName})`);
    }

    const mcpServer = (await this.findReachableMcpServers(context)).find(
      ({ id }) => id === executionRef.mcpServerId,
    );
    const tool = mcpServer?.tools.find(
      ({ name }) => name === executionRef.toolName,
    );

    if (!isDefined(mcpServer) || !isDefined(tool)) {
      return {
        success: false,
        message: `Tool ${toolName} is not offered by any MCP server`,
        error: 'Unknown MCP tool',
      };
    }

    if (
      isDestructiveMcpServerTool(tool) &&
      context.approvedToolName !== toolName
    ) {
      return {
        success: false,
        message: `Tool ${toolName} requires approval`,
        error: `${toolName} may change data: propose it with ${PROPOSE_TOOL_CALL_TOOL_NAME} and let the user approve it.`,
      };
    }

    const { output, isToolUnknownToServer } =
      await this.mcpServerToolCallService.callTool({
        mcpServer,
        toolName: tool.name,
        toolDisplayName: toolName,
        toolArguments,
        userWorkspaceId: context.userWorkspaceId,
      });

    if (!isToolUnknownToServer) {
      return output;
    }

    return {
      success: false,
      message: `MCP server ${mcpServer.label} does not know ${tool.name}; its tool list was refreshed, learn its tools again`,
      error: output.error,
    };
  }

  private async findReachableMcpServers({
    workspaceId,
    application,
    authContext,
  }: Pick<ToolContext, 'workspaceId' | 'application' | 'authContext'>): Promise<
    FlatMcpServer[]
  > {
    // an application's servers check their caller, so a context without one reaches none
    if (!isDefined(authContext)) {
      return [];
    }

    const { flatMcpServerMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatMcpServerMaps'],
        },
      );

    const reachableMcpServers = Object.values(
      flatMcpServerMaps.byUniversalIdentifier,
    ).filter(
      (mcpServer): mcpServer is FlatMcpServer =>
        isDefined(mcpServer) &&
        mcpServer.isActive &&
        canCallerReachApplication({
          callingApplication: application,
          applicationId: mcpServer.applicationId,
          operation: 'trigger',
          workspaceCustomApplicationId:
            authContext.workspace.workspaceCustomApplicationId,
        }),
    );

    const unauthorizedApplicationIds =
      await this.applicationAccessService.findUnauthorizedApplicationIds({
        authContext,
        applicationIds: reachableMcpServers.map(
          ({ applicationId }) => applicationId,
        ),
      });

    return reachableMcpServers.filter(
      ({ applicationId }) => !unauthorizedApplicationIds.has(applicationId),
    );
  }

  private async syncServersDueForToolSync({
    mcpServers,
    userWorkspaceId,
  }: {
    mcpServers: FlatMcpServer[];
    userWorkspaceId: string | undefined;
  }): Promise<boolean> {
    const now = new Date();
    const syncOutcomes = await Promise.all(
      mcpServers
        .filter((mcpServer) => isMcpServerDueForToolSync({ mcpServer, now }))
        .map(async (mcpServer) => {
          const target = { ...mcpServer, userWorkspaceId };

          if (!(await this.mcpServerClientService.canCallerConnect(target))) {
            return false;
          }

          await this.mcpServerToolSyncService.syncTools({
            ...target,
            timeoutMs: CATALOG_TOOL_SYNC_TIMEOUT_MS,
          });

          return true;
        }),
    );

    return syncOutcomes.some((hasSynced) => hasSynced);
  }
}
