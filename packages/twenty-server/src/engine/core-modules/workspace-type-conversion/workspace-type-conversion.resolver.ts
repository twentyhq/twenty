import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { BillingGraphqlApiExceptionFilter } from 'src/engine/core-modules/billing/filters/billing-graphql-api-exception.filter';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { ConvertWorkspaceToCrmInput } from 'src/engine/core-modules/workspace-type-conversion/dtos/convert-workspace-to-crm.input';
import { WorkspaceTypeConversionEligibilityDTO } from 'src/engine/core-modules/workspace-type-conversion/dtos/workspace-type-conversion-eligibility.dto';
import { WorkspaceTypeConversionService } from 'src/engine/core-modules/workspace-type-conversion/services/workspace-type-conversion.service';
import { WorkspaceGraphqlApiExceptionFilter } from 'src/engine/core-modules/workspace/filters/workspace-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';

const WORKSPACE_TYPE_CONVERSION_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: false,
      playground: false,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [
    PermissionFlagType.BILLING,
    PermissionFlagType.ROLES,
    PermissionFlagType.WORKSPACE,
  ],
};

@MetadataResolver()
@UsePipes(ResolverValidationPipe)
@UseFilters(
  WorkspaceGraphqlApiExceptionFilter,
  BillingGraphqlApiExceptionFilter,
  PermissionsGraphqlApiExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
)
@UseGuards(AccessPolicyGuard(WORKSPACE_TYPE_CONVERSION_ACCESS_POLICY))
export class WorkspaceTypeConversionResolver {
  constructor(
    private readonly workspaceTypeConversionService: WorkspaceTypeConversionService,
  ) {}

  @Query(() => WorkspaceTypeConversionEligibilityDTO)
  async workspaceTypeConversionEligibility(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<WorkspaceTypeConversionEligibilityDTO> {
    return this.workspaceTypeConversionService.getEligibility(workspace.id);
  }

  @Mutation(() => Boolean)
  async convertWorkspaceToAppDeveloper(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: AuthContextUser,
  ): Promise<boolean> {
    await this.workspaceTypeConversionService.convertToAppDeveloper({
      workspaceId: workspace.id,
      userId: user.id,
    });

    return true;
  }

  @Mutation(() => Boolean)
  async convertWorkspaceToCrm(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser() user: AuthContextUser,
    @Args() { planKey }: ConvertWorkspaceToCrmInput,
  ): Promise<boolean> {
    await this.workspaceTypeConversionService.convertToCrm({
      workspaceId: workspace.id,
      userId: user.id,
      planKey,
    });

    return true;
  }
}
