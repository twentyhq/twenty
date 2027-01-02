import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { UpsertRecordService } from 'src/engine/core-modules/record-crud/services/upsert-record.service';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowUpsertRecordAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { resolveRecordActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/resolve-record-action-input.util';
import { buildWorkflowActorMetadata } from 'src/modules/workflow/workflow-executor/utils/build-workflow-actor-metadata.util';
import { filterValidFieldsInRecord } from 'src/modules/workflow/workflow-executor/utils/filter-valid-fields-in-record.util';
import { formatWorkflowRecordRelationFields } from 'src/modules/workflow/workflow-executor/utils/format-workflow-record-relation-fields.util';

@Injectable()
export class UpsertRecordWorkflowAction implements WorkflowAction<WorkflowUpsertRecordAction> {
  constructor(
    private readonly upsertRecordService: UpsertRecordService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
  ) {}

  async execute({
    step,
    context,
    runInfo,
  }: WorkflowActionInput<WorkflowUpsertRecordAction>): Promise<WorkflowActionOutput> {
    const { input } = step.settings;

    const objectMetadataInfo =
      await this.workflowMetadataReadService.getObjectMetadataInfo(
        input.objectName,
        runInfo.workspaceId,
      );

    const workflowActionInput = resolveRecordActionInput({
      input,
      objectMetadataInfo,
      context,
    });

    if (!isDefined(workflowActionInput.objectName)) {
      throw new WorkflowStepExecutorException(
        'Failed to upsert: Object name is required',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    const { formattedRecord: formattedObjectRecord } =
      formatWorkflowRecordRelationFields(
        workflowActionInput.objectRecord,
        objectMetadataInfo,
      );

    const filteredObjectRecord = filterValidFieldsInRecord(
      formattedObjectRecord,
      objectMetadataInfo.flatObjectMetadata,
      objectMetadataInfo.flatFieldMetadataMaps,
    );

    const executionContext =
      await this.workflowExecutionContextService.getExecutionContext(runInfo);

    const toolOutput = await this.upsertRecordService.execute({
      objectName: workflowActionInput.objectName,
      objectRecord: filteredObjectRecord,
      authContext: executionContext.authContext,
      createdBy: buildWorkflowActorMetadata(executionContext),
    });

    if (!toolOutput.success) {
      return { error: toolOutput.error || toolOutput.message };
    }

    return {
      result: toolOutput.result,
    };
  }
}
