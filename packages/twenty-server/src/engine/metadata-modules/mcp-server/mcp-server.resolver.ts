import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ApplicationTargetArg } from 'src/engine/decorators/auth/application-target-arg.decorator';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { MCP_SERVER_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-read-access-policy.constant';
import { MCP_SERVER_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/mcp-server/constants/mcp-server-write-access-policy.constant';
import { CreateMcpServerInput } from 'src/engine/metadata-modules/mcp-server/dtos/create-mcp-server.input';
import { McpServerDTO } from 'src/engine/metadata-modules/mcp-server/dtos/mcp-server.dto';
import { UpdateMcpServerInput } from 'src/engine/metadata-modules/mcp-server/dtos/update-mcp-server.input';
import { McpServerGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/mcp-server/interceptors/mcp-server-graphql-api-exception.interceptor';
import { McpServerService } from 'src/engine/metadata-modules/mcp-server/mcp-server.service';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { ApplicationTargetGuard } from 'src/engine/guards/application-target.guard';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

@UseInterceptors(
  WorkspaceMigrationGraphqlApiExceptionInterceptor,
  McpServerGraphqlApiExceptionInterceptor,
)
@MetadataResolver(() => McpServerDTO)
@UseFilters(ApplicationExceptionFilter, AuthGraphqlApiExceptionFilter)
export class McpServerResolver {
  constructor(
    private readonly mcpServerService: McpServerService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {}

  @Query(() => [McpServerDTO])
  @UseGuards(AccessPolicyGuard(MCP_SERVER_READ_ACCESS_POLICY))
  async mcpServers(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<McpServerDTO[]> {
    const [mcpServers, reachableApplications] = await Promise.all([
      this.mcpServerService.findAll(workspace.id),
      this.applicationAccessService.resolveReachableApplications({
        authContext,
        callingApplication,
        operation: 'read',
      }),
    ]);

    return mcpServers.filter(({ applicationId }) =>
      isApplicationReachable({ reachableApplications, applicationId }),
    );
  }

  @Query(() => McpServerDTO, { nullable: true })
  @UseGuards(AccessPolicyGuard(MCP_SERVER_READ_ACCESS_POLICY))
  async mcpServer(
    @Args('id', { type: () => UUIDScalarType }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<McpServerDTO | null> {
    const mcpServer = await this.mcpServerService.findById(id, workspace.id);

    if (!isDefined(mcpServer)) {
      return null;
    }

    return isApplicationReachable({
      reachableApplications:
        await this.applicationAccessService.resolveReachableApplications({
          authContext,
          callingApplication,
          operation: 'read',
        }),
      applicationId: mcpServer.applicationId,
    })
      ? mcpServer
      : null;
  }

  @Mutation(() => McpServerDTO)
  @UseGuards(AccessPolicyGuard(MCP_SERVER_WRITE_ACCESS_POLICY))
  async createMcpServer(
    @Args('input') input: CreateMcpServerInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<McpServerDTO> {
    return await this.mcpServerService.create(
      input,
      workspace.id,
      userWorkspaceId,
    );
  }

  @Mutation(() => McpServerDTO)
  @UseGuards(
    AccessPolicyGuard(MCP_SERVER_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async updateMcpServer(
    @ApplicationTargetArg<UpdateMcpServerInput>('input', {
      kind: 'applicationOwnedEntity',
      metadataName: 'mcpServer',
      idKey: 'id',
      requireApplicationRegistrationOwnership: false,
    })
    input: UpdateMcpServerInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<McpServerDTO> {
    return await this.mcpServerService.update(
      input,
      workspace.id,
      userWorkspaceId,
    );
  }

  @Mutation(() => McpServerDTO)
  @UseGuards(
    AccessPolicyGuard(MCP_SERVER_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async syncMcpServerTools(
    @ApplicationTargetArg(
      'id',
      {
        kind: 'applicationOwnedEntity',
        metadataName: 'mcpServer',
        requireApplicationRegistrationOwnership: false,
      },
      { type: () => UUIDScalarType },
    )
    id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<McpServerDTO> {
    return await this.mcpServerService.syncTools({
      id,
      workspaceId: workspace.id,
      userWorkspaceId,
    });
  }

  @Mutation(() => McpServerDTO)
  @UseGuards(
    AccessPolicyGuard(MCP_SERVER_WRITE_ACCESS_POLICY),
    ApplicationTargetGuard,
  )
  async deleteMcpServer(
    @ApplicationTargetArg(
      'id',
      {
        kind: 'applicationOwnedEntity',
        metadataName: 'mcpServer',
        requireApplicationRegistrationOwnership: false,
      },
      { type: () => UUIDScalarType },
    )
    id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<McpServerDTO> {
    return await this.mcpServerService.delete(id, workspace.id);
  }
}
