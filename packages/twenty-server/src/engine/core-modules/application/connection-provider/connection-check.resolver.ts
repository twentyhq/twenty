import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Query } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ConnectionCheckService } from 'src/engine/core-modules/application/connection-provider/connection-check.service';
import { ConnectionCheckResultDTO } from 'src/engine/core-modules/application/connection-provider/dtos/connection-check-result.dto';
import { ConnectionProviderGraphqlApiExceptionInterceptor } from 'src/engine/core-modules/application/connection-provider/interceptors/connection-provider-graphql-api-exception.interceptor';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ThrottlerGraphqlApiExceptionFilter } from 'src/engine/core-modules/throttler/filters/throttler-graphql-api-exception.filter';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@UseGuards(
  AccessPolicyGuard({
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
    requiredPermissionFlags: [],
  }),
)
@MetadataResolver()
@UseFilters(AuthGraphqlApiExceptionFilter, ThrottlerGraphqlApiExceptionFilter)
@UseInterceptors(ConnectionProviderGraphqlApiExceptionInterceptor)
export class ConnectionCheckResolver {
  constructor(
    private readonly connectionCheckService: ConnectionCheckService,
  ) {}

  @Query(() => [ConnectionCheckResultDTO])
  async connectionChecks(
    @Args('connectionProviderId', { type: () => UUIDScalarType })
    connectionProviderId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ConnectionCheckResultDTO[]> {
    return this.connectionCheckService.runForConnectionProvider({
      connectionProviderId,
      workspaceId,
      userWorkspaceId,
      authContext,
    });
  }
}
