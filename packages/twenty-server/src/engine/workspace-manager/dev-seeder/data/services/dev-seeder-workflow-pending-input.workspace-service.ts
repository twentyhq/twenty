import { Injectable } from '@nestjs/common';

import {
  AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID,
  type AskQuestionItem,
} from 'twenty-shared/ai';
import { FieldActorSource } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { StepStatus, WorkflowActionType } from 'twenty-shared/workflow';
import { type QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { v5 } from 'uuid';

import {
  WorkflowVersionEntity,
  WorkflowVersionStatus,
} from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { APPLICATION_RUN_IDENTITY } from 'src/engine/core-modules/run-identity/constants/application-run-identity.constant';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { AgentRunConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-conversation.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { AgentService } from 'src/engine/metadata-modules/ai/ai-agent/agent.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { askQuestionCall } from 'src/engine/workspace-manager/dev-seeder/data/utils/ask-question-call.util';
import { proposeEmailCall } from 'src/engine/workspace-manager/dev-seeder/data/utils/propose-email-call.util';
import { type SeededEmail } from 'src/engine/workspace-manager/dev-seeder/data/utils/seeded-email.type';
import { type SeededToolCall } from 'src/engine/workspace-manager/dev-seeder/data/utils/seeded-tool-call.type';
import { WorkflowRunStatus } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import { buildWorkflowStepCaller } from 'src/modules/workflow/workflow-executor/utils/build-workflow-step-caller.util';
import { buildWorkflowAgentRunSpec } from 'src/modules/workflow/workflow-executor/workflow-actions/ai-agent/utils/build-workflow-agent-run-spec.util';
import { WorkflowAgentConversationWorkspaceService } from 'src/modules/workflow/workflow-executor/workflow-actions/ai-agent/services/workflow-agent-conversation.workspace-service';
import {
  type WorkflowAction,
  type WorkflowAiAgentAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { WorkflowRunWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';
import { mapAiStepsToUIMessageParts } from 'src/engine/metadata-modules/ai/ai-history/utils/map-ai-steps-to-ui-message-parts.util';
import {
  type WorkflowManualTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const WORKFLOW_PENDING_INPUT_SEED_NAMESPACE =
  '6f0a9a3e-2b1f-4c55-9f0b-7c1d2e3f4a5b';

const seedId = (name: string, workspaceId: string) =>
  v5(`${name}:${workspaceId}`, WORKFLOW_PENDING_INPUT_SEED_NAMESPACE);

const INITIATORS = {
  TIM: {
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    name: 'Tim Apple',
  },
  PHIL: {
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
    name: 'Phil Schiler',
  },
} as const;

type Initiator = keyof typeof INITIATORS;

const QUALIFICATION_QUESTIONS: AskQuestionItem[] = [
  {
    header: 'Budget',
    question: 'Which budget range did Figma mention on the demo call?',
    options: [
      { label: 'Under $10k' },
      { label: '$10k to $50k', isRecommended: true },
      { label: 'Over $50k' },
    ],
  },
  {
    header: 'Owner',
    question: 'Who should own the follow-up?',
    options: [
      { label: 'Tim', description: 'Account executive' },
      { label: 'Phil', description: 'Solutions engineer' },
    ],
  },
  {
    header: 'Channels',
    question: 'Which channels should the follow-up use?',
    allowMultiSelect: true,
    options: [
      { label: 'Email', isRecommended: true },
      { label: 'Call' },
      { label: 'LinkedIn' },
    ],
  },
];

const RENEWAL_REMINDER_EMAIL: SeededEmail = {
  to: 'procurement@stripe.com',
  subject: 'Your Twenty renewal on October 31',
  body: {
    type: 'text',
    text: 'Hi Stripe team,\n\nYour Twenty subscription renews on October 31 for another year at the same price. If you want to add seats or change plans before then, just reply to this email.\n\nBest,\nPhil',
  },
};

type AgentWorkflowToSeed = {
  key: string;
  name: string;
  icon: string;
  stepKey: string;
  stepName: string;
  stepPrompt: string;
  humanInputInstructions: string;
  runKey: string;
  initiator: Initiator;
  runPrompt: string;
  calls: SeededToolCall[];
};

const AGENT_WORKFLOWS_TO_SEED: AgentWorkflowToSeed[] = [
  {
    key: 'qualifyInboundLead',
    name: 'Qualify inbound lead',
    icon: 'IconUserCheck',
    stepKey: 'agentStep',
    stepName: 'Qualify the lead',
    stepPrompt: 'Qualify the inbound lead and draft the first reply.',
    humanInputInstructions:
      'Ask me who should follow up when the lead could go to more than one owner.',
    runKey: 'qualification',
    initiator: 'TIM',
    runPrompt:
      'Qualify the inbound lead from Figma and decide who should follow up.',
    calls: QUALIFICATION_QUESTIONS.map(askQuestionCall),
  },
  {
    key: 'draftRenewalReminder',
    name: 'Draft renewal reminder',
    icon: 'IconMail',
    stepKey: 'renewalAgentStep',
    stepName: 'Draft the reminder',
    stepPrompt:
      'Draft a renewal reminder for the account and have it reviewed before it goes out.',
    humanInputInstructions: 'Have every email reviewed before it goes out.',
    runKey: 'renewalReminder',
    initiator: 'PHIL',
    runPrompt:
      'Stripe renews on October 31. Draft the renewal reminder for their procurement team.',
    calls: [proposeEmailCall(RENEWAL_REMINDER_EMAIL)],
  },
];

const ERROR_HANDLING_OPTIONS = {
  retryOnFailure: { value: 0 },
  continueOnFailure: { value: false },
};

type SeededWorkflow = {
  coreWorkflowId: string;
  coreWorkflowVersionId: string;
  name: string;
  trigger: WorkflowManualTrigger;
  step: WorkflowAction;
};

@Injectable()
export class DevSeederWorkflowPendingInputWorkspaceService {
  constructor(
    private readonly workflowRunWorkspaceService: WorkflowRunWorkspaceService,
    private readonly workflowAgentConversationService: WorkflowAgentConversationWorkspaceService,
    private readonly agentRunConversationService: AgentRunConversationService,
    private readonly agentRunSuspensionService: AgentRunSuspensionService,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly threadService: InboxThreadService,
    private readonly agentService: AgentService,
    @InjectWorkspaceScopedRepository(WorkflowEntity)
    private readonly coreWorkflowRepository: WorkspaceScopedRepository<WorkflowEntity>,
    @InjectWorkspaceScopedRepository(WorkflowVersionEntity)
    private readonly coreWorkflowVersionRepository: WorkspaceScopedRepository<WorkflowVersionEntity>,
  ) {}

  async seed({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<void> {
    const agent = await this.agentService.createOneAgent({
      input: {
        label: 'Workflow Assistant',
        icon: 'IconLego',
        description: 'Runs the seeded workflows that wait for a person.',
        prompt:
          'You are a helpful AI assistant. Complete the task based on the workflow context.',
        modelId: AUTO_SELECT_WORKSPACE_DEFAULT_MODEL_ID,
        responseFormat: { type: 'text' },
      },
      workspaceId,
      authContext: buildSystemAuthContext(workspaceId),
    });

    for (const agentWorkflow of AGENT_WORKFLOWS_TO_SEED) {
      const stepId = seedId(agentWorkflow.stepKey, workspaceId);
      const step: WorkflowAiAgentAction = {
        id: stepId,
        name: agentWorkflow.stepName,
        type: WorkflowActionType.AI_AGENT,
        valid: true,
        settings: {
          input: {
            agentId: agent.id,
            prompt: agentWorkflow.stepPrompt,
            humanInputInstructions: agentWorkflow.humanInputInstructions,
          },
          outputSchema: {},
          errorHandlingOptions: ERROR_HANDLING_OPTIONS,
        },
        nextStepIds: [],
      };
      const workflow = await this.insertWorkflow({
        workspaceId,
        applicationId,
        key: agentWorkflow.key,
        name: agentWorkflow.name,
        icon: agentWorkflow.icon,
        step,
      });
      const workflowRunId = seedId(
        `workflowRun:${agentWorkflow.runKey}`,
        workspaceId,
      );
      const content = (
        await Promise.all(
          agentWorkflow.calls.map(async (call, callIndex) => {
            const toolCallId = seedId(
              callIndex === 0
                ? `toolCall:${agentWorkflow.runKey}`
                : `toolCall:${agentWorkflow.runKey}:${callIndex}`,
              workspaceId,
            );
            const { toolName, input } = call;
            const output = await call.buildPendingOutput();

            return [
              { type: 'tool-call' as const, toolCallId, toolName, input },
              {
                type: 'tool-result' as const,
                toolCallId,
                toolName,
                input,
                output,
              },
            ];
          }),
        )
      ).flat();

      await this.seedPausedRun({
        workspaceId,
        workflowRunId,
        workflow,
        initiator: agentWorkflow.initiator,
        recordConversation: async () => {
          const openConversation = (
            recipientWorkspaceMemberId: string | null,
          ) =>
            this.workflowAgentConversationService.openConversation({
              runInfo: { workspaceId, workflowRunId },
              stepId: workflow.step.id,
              title: workflow.step.name,
              recipientWorkspaceMemberId,
              threadKey: `${workflowRunId}:${workflow.step.id}`,
            });
          // an initiator who cannot hold a chat in this workspace leaves the question with no recipient
          const { threadId } = await openConversation(
            INITIATORS[agentWorkflow.initiator].workspaceMemberId,
          ).catch((error) => {
            if (
              error instanceof AiException &&
              error.code === AiExceptionCode.THREAD_NOT_FOUND
            ) {
              return openConversation(null);
            }

            throw error;
          });

          const openedTurn = await this.agentRunConversationService.openTurn({
            workspaceId,
            threadId,
            agentId: agent.id,
            senderWorkspaceMemberId:
              INITIATORS[agentWorkflow.initiator].workspaceMemberId,
            senderApplicationId: null,
            messages: [{ role: 'user', content: agentWorkflow.runPrompt }],
            createdBy:
              await this.workflowAgentConversationService.findTurnCreatedBy({
                workspaceId,
                workflowRunId,
              }),
          });

          assertIsDefinedOrThrow(openedTurn);

          const { turnId } = openedTurn;

          await this.agentRunSuspensionService.suspend({
            workspaceId,
            threadId,
            condition: { type: 'ANSWER', threadId },
            suspension: {
              caller: buildWorkflowStepCaller({
                workflowRunId,
                stepId: step.id,
              }),
              runSpec: buildWorkflowAgentRunSpec({
                step,
                applicationId,
              }),
              summary: null,
              continuationCount: 0,
            },
          });

          await this.conversationWriterService.insertMessage({
            workspaceId,
            threadId,
            turnId,
            role: InboxMessageRole.ASSISTANT,
            agentId: agent.id,
            senderWorkspaceMemberId: null,
            isAwaitingAnswer: true,
            parts: mapAiStepsToUIMessageParts([{ content }]),
          });

          await this.threadService.recordThreadActivity({
            workspaceId,
            threadId,
            text: workflow.step.name,
          });
        },
      });
    }
  }

  private async seedPausedRun({
    workspaceId,
    workflowRunId,
    workflow,
    initiator,
    recordConversation,
  }: {
    workspaceId: string;
    workflowRunId: string;
    workflow: SeededWorkflow;
    initiator: Initiator;
    recordConversation: () => Promise<unknown>;
  }): Promise<void> {
    await this.workflowRunWorkspaceService.createCoreWorkflowRun({
      workflowRunId,
      coreWorkflowId: workflow.coreWorkflowId,
      coreWorkflowVersionId: workflow.coreWorkflowVersionId,
      workflowName: workflow.name,
      trigger: workflow.trigger,
      steps: [workflow.step],
      createdBy: {
        source: FieldActorSource.MANUAL,
        ...INITIATORS[initiator],
        context: {},
      },
      identity: {
        authority: {
          type: 'workspaceMember',
          workspaceMemberId: INITIATORS[initiator].workspaceMemberId,
        },
        limits: [],
      },
      status: WorkflowRunStatus.ENQUEUED,
      triggerPayload: {},
      workspaceId,
    });

    await this.workflowRunWorkspaceService.startWorkflowRun({
      workflowRunId,
      workspaceId,
    });

    await recordConversation();

    await this.workflowRunWorkspaceService.updateWorkflowRunStepInfo({
      stepId: workflow.step.id,
      stepInfo: { status: StepStatus.PENDING, wait: { type: 'CALLBACK' } },
      workflowRunId,
      workspaceId,
    });
  }

  private async insertWorkflow({
    workspaceId,
    applicationId,
    key,
    name,
    icon,
    step,
  }: {
    workspaceId: string;
    applicationId: string;
    key: string;
    name: string;
    icon: string;
    step: WorkflowAction;
  }): Promise<SeededWorkflow> {
    const coreWorkflowId = seedId(`coreWorkflow:${key}`, workspaceId);
    const coreWorkflowVersionId = seedId(
      `coreWorkflowVersion:${key}`,
      workspaceId,
    );

    const trigger: WorkflowManualTrigger = {
      name: 'Launch manually',
      type: WorkflowTriggerType.MANUAL,
      settings: {
        outputSchema: {},
        icon,
        availability: { type: 'GLOBAL', locations: undefined },
      },
      nextStepIds: [step.id],
    };

    await this.coreWorkflowRepository.insert(workspaceId, {
      id: coreWorkflowId,
      universalIdentifier: seedId(
        `workflowUniversalIdentifier:${key}`,
        workspaceId,
      ),
      applicationId,
      name,
      runAs: APPLICATION_RUN_IDENTITY,
      lastPublishedCoreWorkflowVersionId: coreWorkflowVersionId,
    });

    await this.coreWorkflowVersionRepository.insert(workspaceId, {
      id: coreWorkflowVersionId,
      universalIdentifier: seedId(
        `workflowVersionUniversalIdentifier:${key}`,
        workspaceId,
      ),
      applicationId,
      triggers: [trigger],
      steps: [step] as QueryDeepPartialEntity<WorkflowAction>[],
      status: WorkflowVersionStatus.ACTIVE,
      coreWorkflowId,
    });

    return {
      coreWorkflowId,
      coreWorkflowVersionId,
      name,
      trigger,
      step,
    };
  }
}
