import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';

import {
  type AgentTriggerTargetSettings,
  getAgentTriggerUniversalIdentifier,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { buildCreatedByFromAgent } from 'src/engine/core-modules/actor/utils/build-created-by-from-agent.util';
import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import {
  type RunIdentity,
  runIdentitySchema,
} from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { buildAgentRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-auth-context.util';
import { AgentActorContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { AgentRunCallerHandlerRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-handler-registry.service';
import { AgentRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-runner.service';
import { type AgentRunCallerInput } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-input.type';
import { type AgentRunCallerHandler } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-handler.type';
import { type OwnerWaitingState } from 'src/engine/core-modules/pending-wake-up/types/owner-waiting-state.type';
import { type AgentRunExecutionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-execution-context.type';
import { buildAgentRunThreadId } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-thread-id.util';
import { buildAgentTriggerThreadKey } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/build-agent-trigger-thread-key.util';
import { AGENT_TRIGGER_BASE_SYSTEM_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-trigger-base-system-prompt.constant';
import { type RunAgentTriggerJobData } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/run-agent-trigger-job-data.type';
import { buildAgentTriggerMessages } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/build-agent-trigger-messages.util';
import { buildAgentTriggerPromptDetails } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/build-agent-trigger-prompt-details.util';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// nobody asked for the run, so it acts as the agent's application
const AGENT_TRIGGER_RUN_IDENTITY: RunIdentity = {
  authority: { type: 'application' },
  limits: [],
};

const agentTriggerCallerRefSchema = z.object({
  agentId: z.string(),
  triggerId: z.string(),
  // absent on runs suspended before identities were recorded
  identity: runIdentitySchema.default(AGENT_TRIGGER_RUN_IDENTITY),
  dispatchedRoleId: z.string().optional(),
});

type AgentTriggerCallerRef = z.infer<typeof agentTriggerCallerRefSchema>;

// The id is the one the agent gives the trigger: run threads are keyed on it
type RunnableAgentTrigger = AgentTriggerTargetSettings & { id: string };

type TriggeredRun = {
  agent: AgentEntity;
  trigger: RunnableAgentTrigger;
  executionContext: AgentRunExecutionContext;
};

// Runs an agent on its triggers. A run that waits goes on later with the trigger as its caller,
// as long as the trigger could still start it
@Injectable()
export class AgentTriggerRunnerService
  implements AgentRunCallerHandler, OnModuleInit
{
  private readonly logger = new Logger(AgentTriggerRunnerService.name);

  constructor(
    private readonly agentRunnerService: AgentRunnerService,
    private readonly agentRunSuspensionService: AgentRunSuspensionService,
    private readonly callerHandlerRegistry: AgentRunCallerHandlerRegistryService,
    private readonly agentActorContextService: AgentActorContextService,
    private readonly runIdentityService: RunIdentityService,
    @InjectWorkspaceScopedRepository(AgentEntity)
    private readonly agentRepository: WorkspaceScopedRepository<AgentEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly triggerRowsReadinessService: TriggerRowsReadinessService,
  ) {}

  onModuleInit(): void {
    this.callerHandlerRegistry.register('AGENT_TRIGGER', this);
  }

  // As for a workflow step's keyed conversation: one holding a paused run has no room for
  // another, so the firing starts its own
  private async findConversation({
    workspaceId,
    agent,
    trigger,
  }: {
    workspaceId: string;
    agent: Pick<TriggeredRun['agent'], 'id' | 'applicationId'>;
    trigger: Pick<RunnableAgentTrigger, 'id' | 'conversation'>;
  }): Promise<{ threadId: string; isCreated: boolean }> {
    const buildThreadId = (threadKey: string) =>
      buildAgentRunThreadId({
        applicationId: agent.applicationId,
        agentId: agent.id,
        threadKey,
      });
    const ownConversation = {
      threadId: buildThreadId(buildAgentTriggerThreadKey({ id: trigger.id })),
      isCreated: true,
    };

    if (trigger.conversation?.scope !== 'TRIGGER') {
      return ownConversation;
    }

    const threadId = buildThreadId(buildAgentTriggerThreadKey(trigger));
    const { isWaiting } =
      await this.agentRunSuspensionService.findConversationWait({
        workspaceId,
        thread: { id: threadId, pendingQuestionMessageId: null },
      });

    return isWaiting ? ownConversation : { threadId, isCreated: false };
  }

  async run({
    workspaceId,
    payload,
    ...triggerRef
  }: RunAgentTriggerJobData): Promise<void> {
    const ref: AgentTriggerCallerRef = {
      ...triggerRef,
      identity: AGENT_TRIGGER_RUN_IDENTITY,
    };
    const activeTrigger = await this.findActiveTrigger({ workspaceId, ref });

    if (!isDefined(activeTrigger)) {
      return;
    }

    const { agent, trigger } = activeTrigger;
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    await this.agentRunnerService.start({
      workspaceId,
      conversation: await this.findConversation({
        workspaceId,
        agent,
        trigger,
      }),
      caller: { type: 'AGENT_TRIGGER', ref },
      spec: {
        agentId: agent.id,
        title: agent.label,
        baseSystemPrompt: AGENT_TRIGGER_BASE_SYSTEM_PROMPT,
        instructions: null,
        // nobody is there to answer, so the run can wait but not ask
        capabilities: {
          canAskHumans: false,
          canDelegate: true,
        },
        toolLoadingStrategy: 'lazy',
      },
      prompt: {
        messages: buildAgentTriggerMessages({
          instructions: trigger.instructions,
          payload,
          promptDetails: buildAgentTriggerPromptDetails({
            agentId: agent.id,
            instructions: trigger.instructions,
            payload,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
          }),
        }),
        senderWorkspaceMemberId: null,
        senderApplicationId: agent.applicationId,
      },
    });
  }

  async buildExecutionContext({
    workspaceId,
    caller,
  }: AgentRunCallerInput): Promise<AgentRunExecutionContext> {
    const ref = agentTriggerCallerRefSchema.parse(caller.ref);
    const triggeredRun = await this.findTriggeredRun({ workspaceId, ref });

    if (!isDefined(triggeredRun)) {
      throw new AiException(
        `Trigger ${ref.triggerId} of agent ${ref.agentId} can no longer run`,
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
    }

    return triggeredRun.executionContext;
  }

  async getWaitingState({
    workspaceId,
    caller,
  }: AgentRunCallerInput): Promise<OwnerWaitingState> {
    const ref = agentTriggerCallerRefSchema.parse(caller.ref);

    return isDefined(await this.findTriggeredRun({ workspaceId, ref }))
      ? 'WAITING'
      : 'GONE';
  }

  private async findActiveTrigger({
    workspaceId,
    ref: { agentId, triggerId },
  }: {
    workspaceId: string;
    ref: AgentTriggerCallerRef;
  }): Promise<Pick<TriggeredRun, 'agent' | 'trigger'> | null> {
    const agentRow = await this.agentRepository.findOne(workspaceId, {
      where: { id: agentId },
    });

    if (!isDefined(agentRow)) {
      return null;
    }

    const agent = resolveEffectiveAgent(agentRow);

    // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
    if (
      !(await this.triggerRowsReadinessService.areTriggerRowsReady('AGENT'))
    ) {
      const trigger = agent.triggers.find(
        (agentTrigger) => agentTrigger.id === triggerId,
      );

      return agent.isActive && isDefined(trigger) && trigger.isActive
        ? { agent, trigger }
        : null;
    }

    const { flatTriggerMaps, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatTriggerMaps',
        'flatApplicationMaps',
      ]);
    const application = flatApplicationMaps.byId[agent.applicationId];

    // Jobs and suspended runs name the trigger by the id its agent gives it, which the row's identifier hashes
    const flatTrigger = isDefined(application)
      ? flatTriggerMaps.byUniversalIdentifier[
          getAgentTriggerUniversalIdentifier({
            applicationUniversalIdentifier: application.universalIdentifier,
            agentUniversalIdentifier: agent.universalIdentifier,
            agentTriggerId: triggerId,
          })
        ]
      : undefined;

    if (
      !agent.isActive ||
      !isDefined(flatTrigger) ||
      !flatTrigger.isActive ||
      flatTrigger.agentId !== agent.id ||
      !isDefined(flatTrigger.targetSettings) ||
      !('instructions' in flatTrigger.targetSettings)
    ) {
      return null;
    }

    return {
      agent,
      trigger: { ...flatTrigger.targetSettings, id: triggerId },
    };
  }

  // The trigger may have been turned off or removed, or the agent's role changed, since the run was queued
  private async findTriggeredRun({
    workspaceId,
    ref,
  }: {
    workspaceId: string;
    ref: AgentTriggerCallerRef;
  }): Promise<TriggeredRun | null> {
    const { agentId, triggerId, dispatchedRoleId, identity } = ref;
    const activeTrigger = await this.findActiveTrigger({ workspaceId, ref });

    if (!isDefined(activeTrigger)) {
      return null;
    }

    const { agent, trigger } = activeTrigger;

    const agentContext =
      await this.agentActorContextService.buildApplicationAgentContext({
        workspaceId,
        agent,
      });

    if (!isDefined(agentContext)) {
      this.logger.warn(
        `Skipping trigger ${triggerId} of agent ${agentId}: application ${agent.applicationId} not found`,
      );

      return null;
    }

    const { application, agentRoleId } = agentContext;

    if (isDefined(dispatchedRoleId) && agentRoleId !== dispatchedRoleId) {
      this.logger.warn(
        `Skipping trigger ${triggerId} of agent ${agentId}: its role changed since the run was queued`,
      );

      return null;
    }

    const callerAuthContext = await this.runIdentityService.findAuthContext({
      workspace: agentContext.authContext.workspace,
      identity,
      application,
    });

    if (!isDefined(callerAuthContext)) {
      this.logger.warn(
        `Skipping trigger ${triggerId} of agent ${agentId}: the identity it runs as can no longer be used`,
      );

      return null;
    }

    const authContext = buildAgentRunAuthContext({
      authContext: callerAuthContext,
      agentId: agent.id,
      application,
    });
    const actingAgent = { id: agent.id, label: agent.label };
    const createdBy = buildCreatedByFromAgent({
      agent: actingAgent,
      applicationId: application.id,
    });

    return {
      agent,
      trigger,
      executionContext: {
        authContext: isApplicationAuthContext(authContext)
          ? { ...authContext, actingAgent }
          : authContext,
        actorMetadata: createdBy,
        turnCreatedBy: createdBy,
        userWorkspaceId: null,
      },
    };
  }
}
