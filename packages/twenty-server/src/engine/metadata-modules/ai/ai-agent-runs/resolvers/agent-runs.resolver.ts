import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Args, Int, Query } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { ApplicationTargetArg } from 'src/engine/decorators/auth/application-target-arg.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { ApplicationTargetGuard } from 'src/engine/guards/application-target.guard';
import { AgentService } from 'src/engine/metadata-modules/ai/ai-agent/agent.service';
import { AgentRunDTO } from 'src/engine/metadata-modules/ai/ai-agent-runs/dtos/agent-run.dto';
import { AgentRunInsightsDTO } from 'src/engine/metadata-modules/ai/ai-agent-runs/dtos/agent-run-insights.dto';
import { AgentRunInsightsArgs } from 'src/engine/metadata-modules/ai/ai-agent-runs/dtos/agent-run-insights.input';
import { AgentRunSummaryDTO } from 'src/engine/metadata-modules/ai/ai-agent-runs/dtos/agent-run-summary.dto';
import { AgentRunStatisticsService } from 'src/engine/metadata-modules/ai/ai-agent-runs/services/agent-run-statistics.service';
import { AgentRunsService } from 'src/engine/metadata-modules/ai/ai-agent-runs/services/agent-runs.service';
import { AgentTurnRunIdFenceService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-run-id-fence.service';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: true,
      oauthClient: true,
      application: true,
    },
    requiredPermissionFlags: [PermissionFlagType.AI_SETTINGS],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@MetadataResolver(() => AgentRunDTO)
@UseFilters(ApplicationExceptionFilter, AuthGraphqlApiExceptionFilter)
export class AgentRunsResolver {
  constructor(
    private readonly agentService: AgentService,
    private readonly agentRunsService: AgentRunsService,
    private readonly agentRunStatisticsService: AgentRunStatisticsService,
    private readonly applicationAccessService: ApplicationAccessService,
    private readonly agentTurnRunIdFenceService: AgentTurnRunIdFenceService,
  ) {}

  @Query(() => [AgentRunDTO])
  @UseGuards(ApplicationTargetGuard)
  async agentRuns(
    @ApplicationTargetArg(
      'agentId',
      {
        kind: 'applicationOwnedEntity',
        metadataName: 'agent',
        requireApplicationRegistrationOwnership: false,
      },
      { type: () => UUIDScalarType },
    )
    agentId: string,
    @Args('limit', { type: () => Int, defaultValue: 100 }) limit: number,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
  ): Promise<AgentRunDTO[]> {
    // The application target guard lets unknown ids through, and turns outlive
    // their agent, so a deleted agent's runs would otherwise reach any app
    await this.agentService.findOneAgentById({
      id: agentId,
      workspaceId,
    });
    await this.agentTurnRunIdFenceService.assertHasRunIdOrThrow(workspaceId);

    return this.agentRunsService.findAgentRuns({
      workspaceId,
      workspaceMemberId,
      agentId,
      limit,
    });
  }

  @Query(() => [AgentRunSummaryDTO])
  async agentRunSummaries(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<AgentRunSummaryDTO[]> {
    await this.agentTurnRunIdFenceService.assertHasRunIdOrThrow(workspaceId);

    const flatAgents = await this.applicationAccessService.filterReachable({
      items: await this.agentService.findManyAgents({ workspaceId }),
      authContext,
      callingApplication,
      operation: 'read',
    });

    return this.agentRunStatisticsService.findRunSummaries({
      workspaceId,
      agentIds: flatAgents.map((flatAgent) => flatAgent.id),
    });
  }

  @Query(() => AgentRunInsightsDTO)
  @UseGuards(ApplicationTargetGuard)
  @UsePipes(ResolverValidationPipe)
  async agentRunInsights(
    @ApplicationTargetArg(
      'agentId',
      {
        kind: 'applicationOwnedEntity',
        metadataName: 'agent',
        requireApplicationRegistrationOwnership: false,
      },
      { type: () => UUIDScalarType },
    )
    agentId: string,
    @Args() { timeZone }: AgentRunInsightsArgs,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<AgentRunInsightsDTO> {
    // Same reason as agentRuns: turns outlive their agent
    await this.agentService.findOneAgentById({
      id: agentId,
      workspaceId,
    });
    await this.agentTurnRunIdFenceService.assertHasRunIdOrThrow(workspaceId);

    return this.agentRunStatisticsService.findRunInsights({
      workspaceId,
      agentId,
      timeZone,
    });
  }
}
