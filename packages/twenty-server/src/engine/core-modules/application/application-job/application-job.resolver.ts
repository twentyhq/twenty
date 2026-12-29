import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import {
  type EnqueueJobResult,
  type EnqueueJobsResult,
} from 'twenty-shared/application';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { EnqueueJobResultDTO } from 'src/engine/core-modules/application/application-job/dtos/enqueue-job-result.dto';
import { EnqueueJobInputDTO } from 'src/engine/core-modules/application/application-job/dtos/enqueue-job.input';
import { EnqueueJobsResultDTO } from 'src/engine/core-modules/application/application-job/dtos/enqueue-jobs-result.dto';
import { EnqueueJobsInputDTO } from 'src/engine/core-modules/application/application-job/dtos/enqueue-jobs.input';
import { MessageQueueGraphqlApiExceptionFilter } from 'src/engine/core-modules/message-queue/filters/message-queue-graphql-api-exception.filter';
import { JobStatusDTO } from 'src/engine/core-modules/message-queue/dtos/job-status.dto';
import { ApplicationJobService } from 'src/engine/core-modules/application/application-job/services/application-job.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: false,
      apiKey: false,
      oauthClient: false,
      application: true,
    },
    requiredPermissionFlags: [],
  }),
)
@UseFilters(
  ApplicationExceptionFilter,
  AuthGraphqlApiExceptionFilter,
  MessageQueueGraphqlApiExceptionFilter,
)
@UsePipes(ResolverValidationPipe)
@MetadataResolver()
export class ApplicationJobResolver {
  constructor(private readonly applicationJobService: ApplicationJobService) {}

  @Mutation(() => EnqueueJobResultDTO, {
    deprecationReason: 'Use enqueueJobs instead.',
  })
  async enqueueJob(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser({ allowUndefined: true }) user: AuthContextUser | undefined,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
    @AuthContext() authContext: WorkspaceAuthContext,
    @Args('input') input: EnqueueJobInputDTO,
  ): Promise<EnqueueJobResult> {
    return this.applicationJobService.enqueueJob({
      applicationId: application.id,
      workspaceId: workspace.id,
      userId: user?.id ?? null,
      userWorkspaceId: userWorkspaceId ?? null,
      limits: getAuthContextLimits(authContext),
      input,
    });
  }

  @Query(() => [JobStatusDTO])
  async getJobs(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @Args('jobIds', { type: () => [String] }) jobIds: string[],
  ): Promise<JobStatusDTO[]> {
    return this.applicationJobService.getJobs({
      workspaceId: workspace.id,
      jobIds,
    });
  }

  @Mutation(() => EnqueueJobsResultDTO)
  async enqueueJobs(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser({ allowUndefined: true }) user: AuthContextUser | undefined,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
    @AuthContext() authContext: WorkspaceAuthContext,
    @Args('input') input: EnqueueJobsInputDTO,
  ): Promise<EnqueueJobsResult> {
    return this.applicationJobService.enqueueJobs({
      applicationId: application.id,
      workspaceId: workspace.id,
      userId: user?.id ?? null,
      userWorkspaceId: userWorkspaceId ?? null,
      limits: getAuthContextLimits(authContext),
      input,
    });
  }
}
