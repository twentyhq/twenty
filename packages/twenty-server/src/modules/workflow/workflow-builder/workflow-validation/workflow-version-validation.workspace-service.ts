import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import {
  isWorkflowValidationIssueBlockingActivation,
  isWorkflowValidationIssueBlockingSave,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { isVariableReturnedByRun } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/is-variable-returned-by-run.util';
import { WorkflowSchemaWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-schema/workflow-schema.workspace-service';
import { type WorkflowValidationApplicationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { validateWorkflowContent } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-content.util';
import { CodeStepRunnerService } from 'src/modules/workflow/workflow-executor/workflow-actions/code/services/code-step-runner.service';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

type WorkflowVersionContentArgs = {
  workspaceId: string;
  trigger: WorkflowTrigger | null | undefined;
  steps: WorkflowAction[] | null | undefined;
};

type WorkflowVersionValidationArgs = WorkflowVersionContentArgs & {
  applicationId: string;
};

@Injectable()
export class WorkflowVersionValidationWorkspaceService {
  constructor(
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly codeStepRunnerService: CodeStepRunnerService,
    private readonly workflowSchemaService: WorkflowSchemaWorkspaceService,
  ) {}

  // Legacy versions written before the write-time gate can still hold malformed content, so both malformed and
  // non-activable issues are refused
  async assertWorkflowVersionIsActivableOrThrow(
    args: WorkflowVersionValidationArgs,
  ): Promise<void> {
    const issues = await this.getContentIssues(args);

    const blockingIssues = issues.filter(
      isWorkflowValidationIssueBlockingActivation,
    );

    if (blockingIssues.length === 0) {
      return;
    }

    throw new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
      blockingIssues,
    );
  }

  async assertWorkflowVersionIsNotMalformedOrThrow({
    workspaceId,
    trigger,
    steps,
  }: WorkflowVersionContentArgs): Promise<void> {
    const issues = await validateWorkflowContent({
      trigger,
      steps: steps ?? [],
      context: {
        ...(await this.workflowMetadataReadService.getFlatEntityMaps(
          workspaceId,
        )),
        application: null,
      },
      shouldValidateVariableReferences: false,
    });

    const blockingIssues = issues.filter(isWorkflowValidationIssueBlockingSave);

    if (blockingIssues.length === 0) {
      return;
    }

    throw new WorkflowVersionValidationException(
      WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION,
      blockingIssues,
    );
  }

  async validate({
    workspaceId,
    applicationId,
    trigger,
    steps,
  }: WorkflowVersionValidationArgs): Promise<WorkflowValidationIssue[]> {
    const [metadata, contentWithOutputSchemas] = await Promise.all([
      this.workflowMetadataReadService.getFlatEntityMaps(workspaceId),
      this.workflowSchemaService.fillNonPersistedOutputSchemas({
        trigger,
        steps: steps ?? [],
        workspaceId,
      }),
    ]);

    const issues = await this.getContentIssues({
      workspaceId,
      applicationId,
      ...contentWithOutputSchemas,
    });

    return issues.filter(
      ({ code, path }) =>
        code !== 'VARIABLE_PATH_NOT_FOUND' ||
        !isDefined(path) ||
        !isVariableReturnedByRun({
          variable: path,
          ...contentWithOutputSchemas,
          ...metadata,
        }),
    );
  }

  private async getContentIssues({
    workspaceId,
    applicationId,
    trigger,
    steps,
  }: WorkflowVersionValidationArgs): Promise<WorkflowValidationIssue[]> {
    const [metadata, application] = await Promise.all([
      this.workflowMetadataReadService.getFlatEntityMaps(workspaceId),
      this.getApplicationContext({ workspaceId, applicationId }),
    ]);

    return validateWorkflowContent({
      trigger,
      steps: steps ?? [],
      context: { ...metadata, application },
    });
  }

  private async getApplicationContext({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<WorkflowValidationApplicationContext> {
    const { flatApplicationMaps, flatEventMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
        'flatEventMetadataMaps',
      ]);

    const flatApplication = flatApplicationMaps.byId[applicationId];

    return {
      applicationId,
      flatEventMetadataMaps,
      // Builds through the run's cache, so a version that passes is already built for its first run
      ...(isDefined(flatApplication)
        ? {
            buildCode: (code: string) =>
              this.codeStepRunnerService.getOrBuild({ flatApplication, code }),
          }
        : {}),
    };
  }
}
