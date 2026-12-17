import { UseFilters, UseGuards } from '@nestjs/common';
import { Query } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { WORKFLOW_VERSION_STEP_ACCESS_POLICY } from 'src/engine/core-modules/workflow/constants/workflow-version-step-access-policy.constant';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { PermissionFlagDTO } from 'src/engine/metadata-modules/permission-flag/dtos/permission-flag.dto';
import { PermissionFlagService } from 'src/engine/metadata-modules/permission-flag/permission-flag.service';

// Workflow builders scope AI steps to tool flags without holding the Roles flag that getPermissionFlags needs
@MetadataResolver(() => PermissionFlagDTO)
@UseGuards(AccessPolicyGuard(WORKFLOW_VERSION_STEP_ACCESS_POLICY))
@UseFilters(AuthGraphqlApiExceptionFilter)
export class ToolPermissionFlagResolver {
  constructor(private readonly permissionFlagService: PermissionFlagService) {}

  @Query(() => [PermissionFlagDTO])
  async getToolPermissionFlags(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<PermissionFlagDTO[]> {
    const permissionFlags = await this.permissionFlagService.findAll(
      workspace.id,
    );

    return permissionFlags.filter(
      (permissionFlag) => permissionFlag.permissionType === 'tool',
    );
  }
}
