import { UseFilters, UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Query } from '@nestjs/graphql';

import { type Request } from 'express';
import { PermissionFlagType } from 'twenty-shared/constants';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { OAuthClientInstallRequestDTO } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/dtos/oauth-client-install-request.dto';
import { OAuthClientInstallRequestStatus } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/enums/oauth-client-install-request-status.enum';
import { OAuthClientInstallService } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install.service';
import { toPublicApplicationRegistrationDto } from 'src/engine/core-modules/application/application-oauth/oauth-client-registration/utils/to-public-application-registration-dto.util';
import { ApplicationRegistrationAssetUrlService } from 'src/engine/core-modules/application/application-registration/application-registration-asset-url.service';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ThrottlerGraphqlApiExceptionFilter } from 'src/engine/core-modules/throttler/filters/throttler-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// Same principals as the consent itself
const REQUEST_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: false,
      playground: true,
      workspaceAgnostic: true,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [],
};

const REVIEW_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [PermissionFlagType.APPLICATIONS],
};

@UseFilters(
  ApplicationExceptionFilter,
  AuthGraphqlApiExceptionFilter,
  ThrottlerGraphqlApiExceptionFilter,
)
@MetadataResolver()
export class OAuthClientInstallResolver {
  constructor(
    private readonly oAuthClientInstallService: OAuthClientInstallService,
    private readonly applicationRegistrationAssetUrlService: ApplicationRegistrationAssetUrlService,
  ) {}

  @Query(() => OAuthClientInstallRequestStatus)
  @UseGuards(AccessPolicyGuard(REQUEST_ACCESS_POLICY))
  async oAuthClientInstallRequestStatus(
    @Args('clientId') clientId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @Context() context: { req: Request },
  ): Promise<OAuthClientInstallRequestStatus> {
    return this.oAuthClientInstallService.getRequestStatus({
      clientId,
      requestIp: context.req.ip,
      workspaceId,
      userWorkspaceId,
    });
  }

  @Mutation(() => OAuthClientInstallRequestStatus)
  @UseGuards(AccessPolicyGuard(REQUEST_ACCESS_POLICY))
  async requestOAuthClientInstall(
    @Args('clientId') clientId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @Context() context: { req: Request },
  ): Promise<OAuthClientInstallRequestStatus> {
    return this.oAuthClientInstallService.requestInstall({
      clientId,
      requestIp: context.req.ip,
      workspaceId,
      userWorkspaceId,
    });
  }

  @Query(() => [OAuthClientInstallRequestDTO])
  @UseGuards(AccessPolicyGuard(REVIEW_ACCESS_POLICY))
  async pendingOAuthClientInstallRequests(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<OAuthClientInstallRequestDTO[]> {
    const installRequests =
      await this.oAuthClientInstallService.findPendingRequests(workspaceId);

    return installRequests.map(
      ({ id, applicationRegistration, userWorkspace }) => ({
        id,
        userId: userWorkspace.userId,
        applicationRegistration: toPublicApplicationRegistrationDto({
          registration: applicationRegistration,
          logoUrl: this.applicationRegistrationAssetUrlService.buildLogoUrl(
            applicationRegistration,
          ),
        }),
        redirectUris: applicationRegistration.oAuthRedirectUris,
      }),
    );
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(REVIEW_ACCESS_POLICY))
  async acceptOAuthClientInstallRequest(
    @Args('id', { type: () => UUIDScalarType }) requestId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    await this.oAuthClientInstallService.acceptRequestOrThrow({
      requestId,
      workspaceId,
    });

    return true;
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(REVIEW_ACCESS_POLICY))
  async declineOAuthClientInstallRequest(
    @Args('id', { type: () => UUIDScalarType }) requestId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    await this.oAuthClientInstallService.declineRequestOrThrow({
      requestId,
      workspaceId,
    });

    return true;
  }
}
