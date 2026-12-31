import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { Injectable, type OnModuleInit } from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IsNull, Not } from 'typeorm';
import { z } from 'zod';

import { accessLimitSchema } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type OwnerWaitingState } from 'src/engine/core-modules/pending-wake-up/types/owner-waiting-state.type';
import { AGENT_RUN_BASE_SYSTEM_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-base-system-prompt.constant';
import { type AgentRunDelegation } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/agent-run-delegation.type';
import { AgentRunCallerHandlerRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-handler-registry.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { type AgentRunCallerHandler } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-handler.type';
import { type AgentRunCallerInput } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-input.type';
import { type AgentRunCallerOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-outcome.type';
import { type AgentRunCaller } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller.type';
import { type AgentRunExecutionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-execution-context.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { type RunAgentJobData } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/run-agent-job-data.type';
import { buildAgentRunThreadId } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-thread-id.util';
import { buildDelegatedRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-delegated-run-auth-context.util';
import { buildDelegatedRunLimits } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-delegated-run-limits.util';
import { resolveAgentRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-auth-context.util';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const AGENT_DELEGATION_CALLER_TYPE = 'AGENT_DELEGATION';

const agentDelegationCallerRefSchema = z.object({
  runId: z.string(),
  parent: z.object({
    threadId: z.string(),
    caller: z.object({
      type: z.string(),
      ref: z.record(z.string(), z.unknown()),
    }),
  }),
  // what the parent acted within when it handed the work over
  limits: z.array(accessLimitSchema),
});

type AgentDelegationCallerRef = z.infer<typeof agentDelegationCallerRefSchema>;

type DelegatingRun = {
  threadId: string;
  caller: AgentRunCaller;
  persona: ResolvedAgentRunPersona;
  executionContext: AgentRunExecutionContext;
  isReviewed: boolean;
};

@Injectable()
export class AgentRunDelegationService
  implements AgentRunCallerHandler, OnModuleInit
{
  constructor(
    private readonly callerHandlerRegistry: AgentRunCallerHandlerRegistryService,
    private readonly agentRunSuspensionService: AgentRunSuspensionService,
    private readonly itemAccessService: ItemAccessService,
    private readonly applicationAccessService: ApplicationAccessService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
  ) {}

  onModuleInit(): void {
    this.callerHandlerRegistry.register(AGENT_DELEGATION_CALLER_TYPE, this);
  }

  async findDelegation({
    workspaceId,
    parent: { threadId, caller, persona, executionContext, isReviewed },
    startRun,
  }: {
    workspaceId: string;
    parent: DelegatingRun;
    // the runner's, passed in as the runner is what builds the delegation
    startRun: (run: RunAgentJobData) => Promise<void>;
  }): Promise<AgentRunDelegation | undefined> {
    const parentApplication =
      persona.type === 'assistant' ? undefined : persona.application;
    const parentRunAuthContext = resolveAgentRunAuthContext({
      persona,
      authContext: executionContext.authContext,
    });

    if (!isDefined(parentRunAuthContext)) {
      return undefined;
    }

    const [{ flatAgentMaps }, reachableApplications, isRunnableByParent] =
      await Promise.all([
        this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatAgentMaps',
        ]),
        this.applicationAccessService.resolveReachableApplications({
          authContext: parentRunAuthContext,
          callingApplication: parentApplication,
          operation: 'trigger',
        }),
        this.itemAccessService.buildIsPermittedToCaller({
          workspaceId,
          metadataName: 'agent',
          permissionFlag: ItemPermissionFlag.AGENT_RUN,
          authContext: parentRunAuthContext,
        }),
      ]);
    const agents = Object.values(flatAgentMaps.byUniversalIdentifier)
      .filter(isDefined)
      .map(resolveEffectiveAgent)
      .filter(
        (agent) =>
          agent.isActive &&
          !agent.isSystem &&
          (!agent.isPrivate || isRunnableByParent(agent)) &&
          isApplicationReachable({
            reachableApplications,
            applicationId: agent.applicationId,
          }),
      );

    if (!isNonEmptyArray(agents)) {
      return undefined;
    }

    const limits = buildDelegatedRunLimits(parentRunAuthContext);

    return {
      agents: agents.map(({ id, label, description }) => ({
        id,
        label,
        description,
      })),
      startRun: async ({ agentId, input, thread }) => {
        const agent = agents.find(({ id }) => id === agentId);

        if (!isDefined(agent)) {
          throw new AiException(
            `Agent ${agentId} cannot be run from here`,
            AiExceptionCode.AGENT_NOT_FOUND,
          );
        }

        const runId = randomUUID();
        const delegatedThreadId = buildAgentRunThreadId({
          applicationId: agent.applicationId,
          agentId: agent.id,
          threadKey: isDefined(thread)
            ? `delegation:${threadId}:${thread.key}`
            : `run:${runId}`,
        });

        // as for a keyed conversation of the API: one waiting on an earlier run refuses the next
        if (isDefined(thread)) {
          await this.agentRunSuspensionService.assertConversationNotSuspended({
            workspaceId,
            threadId: delegatedThreadId,
          });
        }

        const ref: AgentDelegationCallerRef = {
          runId,
          parent: { threadId, caller },
          limits,
        };

        await startRun({
          workspaceId,
          conversation: {
            threadId: delegatedThreadId,
            isCreated: !isDefined(thread),
          },
          caller: { type: AGENT_DELEGATION_CALLER_TYPE, ref },
          spec: {
            agentId: agent.id,
            title: agent.label,
            baseSystemPrompt: AGENT_RUN_BASE_SYSTEM_PROMPT,
            instructions: null,
            // its caller is a run, which cannot answer, and delegation stops at one level
            capabilities: {
              canAskHumans: false,
              isDelegatorReviewed: isReviewed,
            },
            toolLoadingStrategy: 'lazy',
          },
          turnId: runId,
          prompt: {
            messages: [{ role: 'user', content: input }],
            senderWorkspaceMemberId: null,
            senderApplicationId: parentApplication?.id ?? null,
          },
        });

        return { runId, threadId: delegatedThreadId };
      },
    };
  }

  // Derived from the parent's caller on each segment, so the run loses what its parent loses
  async buildExecutionContext({
    workspaceId,
    caller,
  }: AgentRunCallerInput): Promise<AgentRunExecutionContext> {
    const { parent, limits } = agentDelegationCallerRefSchema.parse(caller.ref);
    const parentExecutionContext = await this.callerHandlerRegistry
      .getHandlerOrThrow(parent.caller.type)
      .buildExecutionContext({ workspaceId, caller: parent.caller });

    return {
      ...parentExecutionContext,
      authContext: buildDelegatedRunAuthContext({
        parentCallerAuthContext: parentExecutionContext.authContext,
        limits,
      }),
    };
  }

  async getWaitingState({
    workspaceId,
    caller,
  }: AgentRunCallerInput): Promise<OwnerWaitingState> {
    const { runId, parent } = agentDelegationCallerRefSchema.parse(caller.ref);
    const parentCallerWaitingState = await this.callerHandlerRegistry
      .getHandlerOrThrow(parent.caller.type)
      .getWaitingState({ workspaceId, caller: parent.caller });

    if (parentCallerWaitingState === 'GONE') {
      return 'GONE';
    }

    if (
      isDefined(
        await this.agentRunSuspensionService.findRunWaitingOnRun({
          workspaceId,
          threadId: parent.threadId,
          runId,
        }),
      )
    ) {
      return 'WAITING';
    }

    // the parent suspends before it lets go of its conversation, so one still at work has yet to wait
    const isParentAtWork = await this.threadRepository.existsBy(workspaceId, {
      id: parent.threadId,
      activeStreamId: Not(IsNull()),
    });

    return isParentAtWork ? 'NOT_READY' : 'GONE';
  }

  async onOutcome({
    workspaceId,
    caller,
    outcome,
  }: AgentRunCallerInput & { outcome: AgentRunCallerOutcome }): Promise<void> {
    const { runId, parent } = agentDelegationCallerRefSchema.parse(caller.ref);
    const parentWakeUp =
      await this.agentRunSuspensionService.findRunWaitingOnRun({
        workspaceId,
        threadId: parent.threadId,
        runId,
      });

    if (!isDefined(parentWakeUp)) {
      return;
    }

    await this.agentRunSuspensionService.scheduleContinuation({
      workspaceId,
      threadId: parent.threadId,
      wakeUpId: parentWakeUp.id,
      outcome: { type: 'RUN_SETTLED', run: outcome },
    });
  }
}
