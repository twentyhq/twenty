import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation, Parent, ResolveField } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { ApplicationPendingPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-permissions.dto';
import { OAuthClientRecordsLimitDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/oauth-client-records-limit.dto';
import { SaveOAuthClientRecordsLimitInput } from 'src/engine/core-modules/application/application-grant-role/dtos/save-oauth-client-records-limit.input';
import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { fromApplicationGrantRolePendingPermissionsToDto } from 'src/engine/core-modules/application/application-grant-role/utils/from-application-grant-role-pending-permissions-to-dto.util';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { ApplicationDTO } from 'src/engine/core-modules/application/dtos/application.dto';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';

// A client must not be able to widen its own access
const APPLICATION_GRANT_ROLE_WRITE_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: false,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [
    PermissionFlagType.APPLICATIONS,
    PermissionFlagType.ROLES,
  ],
};

@MetadataResolver(() => ApplicationDTO)
@UseFilters(ApplicationExceptionFilter, AuthGraphqlApiExceptionFilter)
export class ApplicationGrantRoleResolver {
  constructor(
    private readonly applicationGrantRoleService: ApplicationGrantRoleService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  @ResolveField(() => ApplicationPendingPermissionsDTO, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async pendingPermissions(
    @Parent() application: Pick<ApplicationDTO, 'id'>,
    @AuthWorkspace()
    { id: workspaceId, workspaceCustomApplicationId }: WorkspaceEntity,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<ApplicationPendingPermissionsDTO | null> {
    const readableApplication =
      await this.applicationService.findReadableInstalledFlatApplication({
        applicationId: application.id,
        workspaceId,
        workspaceCustomApplicationId,
        callingApplication,
      });

    if (!isDefined(readableApplication)) {
      return null;
    }

    const pendingPermissions =
      await this.applicationGrantRoleService.findPendingPermissions({
        workspaceId,
        applicationId: readableApplication.id,
      });

    if (!isDefined(pendingPermissions)) {
      return null;
    }

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return fromApplicationGrantRolePendingPermissionsToDto({
      pendingPermissions,
      flatObjectMetadataMaps,
    });
  }

  @ResolveField(() => OAuthClientRecordsLimitDTO, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async oAuthClientRecordsLimit(
    @Parent() application: Pick<ApplicationDTO, 'id'>,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<OAuthClientRecordsLimitDTO | null> {
    return this.applicationGrantRoleService.findOAuthClientRecordsLimit({
      workspaceId,
      applicationId: application.id,
    });
  }

  @Mutation(() => ApplicationDTO)
  @UseGuards(AccessPolicyGuard(APPLICATION_GRANT_ROLE_WRITE_ACCESS_POLICY))
  @UseInterceptors(WorkspaceMigrationGraphqlApiExceptionInterceptor)
  async saveOAuthClientRecordsLimit(
    @Args('input')
    { applicationId, ...recordsPermissions }: SaveOAuthClientRecordsLimitInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<ApplicationEntity> {
    await this.applicationGrantRoleService.saveOAuthClientRecordsLimit({
      workspaceId,
      applicationId,
      recordsPermissions,
    });

    return this.applicationService.findOneApplicationOrThrow({
      id: applicationId,
      workspaceId,
    });
  }

  @Mutation(() => ApplicationDTO)
  @UseGuards(AccessPolicyGuard(APPLICATION_GRANT_ROLE_WRITE_ACCESS_POLICY))
  async approveApplicationPendingPermissions(
    @Args('applicationId', { type: () => UUIDScalarType })
    applicationId: string,
    @Args('applicationVersion') applicationVersion: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<ApplicationEntity> {
    await this.applicationGrantRoleService.approvePendingPermissions({
      workspaceId,
      applicationId,
      applicationVersion,
    });

    return this.applicationService.findOneApplicationOrThrow({
      id: applicationId,
      workspaceId,
    });
  }
}
