import { Injectable } from '@nestjs/common';

import {
  MALFORMED_WORKFLOW_VALIDATION_ISSUE_CODES,
  NON_ACTIVABLE_WORKFLOW_VALIDATION_ISSUE_CODES,
  validateWorkflowStructure,
  WorkflowActionType,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';
import { isDefined } from 'twenty-shared/utils';

import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { OBJECT_TARGETING_ACTION_TYPES } from 'src/modules/workflow/workflow-builder/workflow-validation/constants/object-targeting-action-types.constant';
import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { getCodeStepCompilationIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-code-step-compilation-issues.util';
import { getWorkflowRecordStepMetadataIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-record-step-metadata-issues.util';
import { validateWorkflowAiAgentStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-ai-agent-step.util';
import { validateWorkflowClassifyStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-classify-step.util';
import { validateWorkflowConversationStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-conversation-step.util';
import { CodeStepRunnerService } from 'src/modules/workflow/workflow-executor/workflow-actions/code/services/code-step-runner.service';
import { isWorkflowCodeAction } from 'src/modules/workflow/workflow-executor/workflow-actions/code/guards/is-workflow-code-action.guard';
import {
  type WorkflowAction,
  type WorkflowCodeAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const isBlockingActivation = (issue: WorkflowValidationIssue): boolean =>
  MALFORMED_WORKFLOW_VALIDATION_ISSUE_CODES.has(issue.code) ||
  NON_ACTIVABLE_WORKFLOW_VALIDATION_ISSUE_CODES.has(issue.code);

@Injectable()
export class WorkflowVersionValidationWorkspaceService {
  constructor(
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly codeStepRunnerService: CodeStepRunnerService,
  ) {}

  // Legacy versions written before the write-time gate can still hold malformed content, so both malformed and
  // non-activable issues are refused
  async assertWorkflowVersionIsActivableOrThrow({
    workspaceId,
    applicationId,
    trigger,
    steps,
  }: {
    workspaceId: string;
    applicationId: string;
    trigger: WorkflowTrigger | null | undefined;
    steps: WorkflowAction[] | null | undefined;
  }): Promise<void> {
    const issues = await this.collectIssues({
      workspaceId,
      applicationId,
      trigger: trigger ?? null,
      steps: steps ?? [],
    });

    const blockingIssues = issues.filter(isBlockingActivation);

    if (blockingIssues.length === 0) {
      return;
    }

    throw new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
      blockingIssues,
    );
  }

  private async collectIssues({
    workspaceId,
    applicationId,
    trigger,
    steps,
  }: {
    workspaceId: string;
    applicationId: string;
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

    const codeStepIssues = await this.getCodeStepIssues({
      workspaceId,
      applicationId,
      codeSteps: steps.filter(isWorkflowCodeAction),
    });

    const metadataIssues = await this.validateWorkspaceMetadata({
      workspaceId,
      steps,
    });

    return [
      ...structureResult.errors,
      ...structureResult.warnings,
      ...stepTypeIssues,
      ...codeStepIssues,
      ...metadataIssues,
    ];
  }

  // Builds through the run's cache, so a version that passes is already built for its first run
  private async getCodeStepIssues({
    workspaceId,
    applicationId,
    codeSteps,
  }: {
    workspaceId: string;
    applicationId: string;
    codeSteps: WorkflowCodeAction[];
  }): Promise<WorkflowValidationIssue[]> {
    if (codeSteps.length === 0) {
      return [];
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const flatApplication = flatApplicationMaps.byId[applicationId];

    // builds are stored per application, so there is nothing to build against without one
    if (!isDefined(flatApplication)) {
      return [];
    }

    const issues = await Promise.all(
      codeSteps.map((step) =>
        getCodeStepCompilationIssues({
          step,
          build: (code) =>
            this.codeStepRunnerService.getOrBuild({ flatApplication, code }),
        }),
      ),
    );

    return issues.flat();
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
