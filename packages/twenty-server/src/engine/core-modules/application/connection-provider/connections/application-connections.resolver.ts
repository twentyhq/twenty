import {
  UseGuards,
  UseInterceptors,
  UsePipes,
  UseFilters,
} from '@nestjs/common';
import { Args, ID, Mutation, Query } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ConnectionProviderGraphqlApiExceptionInterceptor } from 'src/engine/core-modules/application/connection-provider/interceptors/connection-provider-graphql-api-exception.interceptor';
import { AppConnectionObjectDto } from 'src/engine/core-modules/application/connection-provider/connections/dtos/app-connection.object';
import { ListAppConnectionsInput } from 'src/engine/core-modules/application/connection-provider/connections/dtos/list-app-connections.input';
import { ReportAppConnectionAuthFailureInput } from 'src/engine/core-modules/application/connection-provider/connections/dtos/report-app-connection-auth-failure.input';
import { ApplicationConnectionAuthFailureService } from 'src/engine/core-modules/application/connection-provider/connections/services/application-connection-auth-failure.service';
import { ApplicationConnectionsListService } from 'src/engine/core-modules/application/connection-provider/connections/services/application-connections-list.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { APPLICATION_CONNECTION_ACCESS_POLICY } from 'src/engine/core-modules/application/connection-provider/connections/constants/application-connection-access-policy.constant';
import { APPLICATION_CONNECTION_WRITE_ACCESS_POLICY } from 'src/engine/core-modules/application/connection-provider/connections/constants/application-connection-write-access-policy.constant';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@UseInterceptors(ConnectionProviderGraphqlApiExceptionInterceptor)
@UsePipes(ResolverValidationPipe)
@MetadataResolver()
@UseFilters(AuthGraphqlApiExceptionFilter)
export class ApplicationConnectionsResolver {
  constructor(
    private readonly listService: ApplicationConnectionsListService,
    private readonly authFailureService: ApplicationConnectionAuthFailureService,
  ) {}

  @Query(() => [AppConnectionObjectDto])
  @UseGuards(AccessPolicyGuard(APPLICATION_CONNECTION_ACCESS_POLICY))
  async appConnections(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
    @Args('filter', { nullable: true }) filter?: ListAppConnectionsInput,
  ): Promise<AppConnectionObjectDto[]> {
    return this.listService.list({
      applicationId: application.id,
      workspaceId: workspace.id,
      requestUserWorkspaceId: userWorkspaceId ?? null,
      filter: filter ?? {},
    });
  }

  @Query(() => AppConnectionObjectDto)
  @UseGuards(AccessPolicyGuard(APPLICATION_CONNECTION_ACCESS_POLICY))
  async appConnection(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
    @Args('id', { type: () => ID }) id: string,
  ): Promise<AppConnectionObjectDto> {
    return this.listService.getOne({
      applicationId: application.id,
      workspaceId: workspace.id,
      requestUserWorkspaceId: userWorkspaceId ?? null,
      id,
    });
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(APPLICATION_CONNECTION_WRITE_ACCESS_POLICY))
  async reportAppConnectionAuthFailure(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @Args('input') input: ReportAppConnectionAuthFailureInput,
  ): Promise<boolean> {
    await this.authFailureService.reportAuthFailureOrThrow({
      applicationId: application.id,
      workspaceId: workspace.id,
      id: input.id,
      reason: input.reason ?? null,
    });

    return true;
  }
}
