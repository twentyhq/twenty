import { UseFilters, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { WORKSPACE_MEMBER_REACTIVATION_ACCESS_POLICY } from 'src/engine/core-modules/user-workspace/constants/workspace-member-reactivation-access-policy.constant';
import { WORKSPACE_MEMBER_SUSPENSION_ACCESS_POLICY } from 'src/engine/core-modules/user-workspace/constants/workspace-member-suspension-access-policy.constant';
import { UserWorkspaceSuspensionService } from 'src/engine/core-modules/user-workspace/services/user-workspace-suspension.service';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';

@MetadataResolver(() => UserWorkspaceEntity)
@UseFilters(PermissionsGraphqlApiExceptionFilter, AuthGraphqlApiExceptionFilter)
export class UserWorkspaceSuspensionResolver {
  constructor(
    private readonly userWorkspaceSuspensionService: UserWorkspaceSuspensionService,
  ) {}

  @Query(() => [UserWorkspaceEntity])
  @UseGuards(AccessPolicyGuard(WORKSPACE_MEMBER_SUSPENSION_ACCESS_POLICY))
  async suspendedUserWorkspaces(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<UserWorkspaceEntity[]> {
    return this.userWorkspaceSuspensionService.findSuspendedUserWorkspaces(
      workspaceId,
    );
  }

  @Mutation(() => UserWorkspaceEntity)
  @UseGuards(AccessPolicyGuard(WORKSPACE_MEMBER_SUSPENSION_ACCESS_POLICY))
  async suspendWorkspaceMember(
    @Args('workspaceMemberId', { type: () => UUIDScalarType })
    workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthUserWorkspaceId() actingUserWorkspaceId: string,
  ): Promise<UserWorkspaceEntity> {
    return this.userWorkspaceSuspensionService.suspendWorkspaceMember({
      workspaceMemberId,
      workspaceId,
      actingUserWorkspaceId,
    });
  }

  @Mutation(() => UserWorkspaceEntity)
  @UseGuards(AccessPolicyGuard(WORKSPACE_MEMBER_REACTIVATION_ACCESS_POLICY))
  async reactivateWorkspaceMember(
    @Args('workspaceMemberId', { type: () => UUIDScalarType })
    workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<UserWorkspaceEntity> {
    return this.userWorkspaceSuspensionService.reactivateWorkspaceMember({
      workspaceMemberId,
      workspaceId,
    });
  }
}
