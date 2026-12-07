import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  MALFORMED_WORKFLOW_VALIDATION_ISSUE_CODES,
  NON_ACTIVABLE_WORKFLOW_VALIDATION_ISSUE_CODES,
  validateWorkflowStructure,
  WorkflowActionType,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';
import { Repository } from 'typeorm';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { OBJECT_TARGETING_ACTION_TYPES } from 'src/modules/workflow/workflow-builder/workflow-validation/constants/object-targeting-action-types.constant';
import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { type WorkflowVersionActivationIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-version-activation-issues.type';
import { getWorkflowEmailStepSenderIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-email-step-sender-issues.util';
import { getWorkflowRecordStepMetadataIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-record-step-metadata-issues.util';
import { validateWorkflowAiAgentStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-ai-agent-step.util';
import { validateWorkflowClassifyStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-classify-step.util';
import { validateWorkflowConversationStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-conversation-step.util';
import { isWorkflowDraftEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/guards/is-workflow-draft-email-action.guard';
import { isWorkflowSendEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/guards/is-workflow-send-email-action.guard';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const isBlockingActivation = (issue: WorkflowValidationIssue): boolean =>
  MALFORMED_WORKFLOW_VALIDATION_ISSUE_CODES.has(issue.code) ||
  NON_ACTIVABLE_WORKFLOW_VALIDATION_ISSUE_CODES.has(issue.code);

@Injectable()
export class WorkflowVersionValidationWorkspaceService {
  constructor(
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
  ) {}

  // Legacy versions written before the write-time gate can still hold malformed content, so both malformed and
  // non-activable issues are refused
  async assertWorkflowVersionIsActivableOrThrow({
    workspaceId,
    trigger,
    steps,
  }: {
    workspaceId: string;
    trigger: WorkflowTrigger | null | undefined;
    steps: WorkflowAction[] | null | undefined;
  }): Promise<void> {
    const { blockingIssues } = await this.findActivationIssues({
      workspaceId,
      trigger,
      steps,
    });

    if (blockingIssues.length === 0) {
      return;
    }

    throw new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
      blockingIssues,
    );
  }

  async findActivationIssues({
    workspaceId,
    trigger,
    steps,
  }: {
    workspaceId: string;
    trigger: WorkflowTrigger | null | undefined;
    steps: WorkflowAction[] | null | undefined;
  }): Promise<WorkflowVersionActivationIssues> {
    const issues = await this.collectIssues({
      workspaceId,
      trigger: trigger ?? null,
      steps: steps ?? [],
    });

    return {
      blockingIssues: issues.filter(isBlockingActivation),
      unresolvedVariableIssues: issues.filter(
        ({ code }) => code === 'VARIABLE_PATH_NOT_FOUND',
      ),
    };
  }

  private async collectIssues({
    workspaceId,
    trigger,
    steps,
  }: {
    workspaceId: string;
    trigger: WorkflowTrigger | null;
    steps: WorkflowAction[];
  }): Promise<WorkflowValidationIssue[]> {
    const structureResult = validateWorkflowStructure({ trigger, steps });

    const stepTypeIssues = steps.flatMap((step) => {
      if (step.type === WorkflowActionType.AI_AGENT) {
        return [
          ...validateWorkflowAiAgentStep({ step }),
          ...validateWorkflowConversationStep(step),
        ];
      }

      if (step.type === WorkflowActionType.SEND_CHAT_MESSAGE) {
        return validateWorkflowConversationStep(step);
      }

      if (step.type === WorkflowActionType.CLASSIFY) {
        return validateWorkflowClassifyStep(step);
      }

      return [];
    });

    const metadataIssues = await this.validateWorkspaceMetadata({
      workspaceId,
      steps,
    });

    const emailStepSenderIssues = await this.validateEmailStepSenders({
      workspaceId,
      steps,
    });

    return [
      ...structureResult.errors,
      ...structureResult.warnings,
      ...stepTypeIssues,
      ...metadataIssues,
      ...emailStepSenderIssues,
    ];
  }

  private async validateEmailStepSenders({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: WorkflowAction[];
  }): Promise<WorkflowValidationIssue[]> {
    const hasEmailStep = steps.some(
      (step) =>
        isWorkflowSendEmailAction(step) || isWorkflowDraftEmailAction(step),
    );

    if (!hasEmailStep) {
      return [];
    }

    const connectedAccounts = await this.connectedAccountRepository.find({
      where: { workspaceId },
      select: {
        id: true,
        handle: true,
        provider: true,
        scopes: true,
        connectionParameters: true,
        archivedAt: true,
      },
    });

    return getWorkflowEmailStepSenderIssues({ steps, connectedAccounts });
  }

  private async validateWorkspaceMetadata({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: WorkflowAction[];
  }): Promise<WorkflowValidationIssue[]> {
    const hasRecordStep = steps.some((step) =>
      OBJECT_TARGETING_ACTION_TYPES.has(step.type),
    );

    if (!hasRecordStep) {
      return [];
    }

    const {
      objectIdByNameSingular,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workflowMetadataReadService.getFlatEntityMaps(workspaceId);

    return getWorkflowRecordStepMetadataIssues({
      steps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      objectIdByNameSingular,
    });
  }
}
