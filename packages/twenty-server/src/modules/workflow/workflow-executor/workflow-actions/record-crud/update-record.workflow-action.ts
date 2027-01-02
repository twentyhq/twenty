import { Injectable } from '@nestjs/common';

import { isDefined, isValidUuid } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { UpdateRecordService } from 'src/engine/core-modules/record-crud/services/update-record.service';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowUpdateRecordAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { filterValidFieldsInRecord } from 'src/modules/workflow/workflow-executor/utils/filter-valid-fields-in-record.util';
import { formatWorkflowRecordRelationFields } from 'src/modules/workflow/workflow-executor/utils/format-workflow-record-relation-fields.util';
import { resolveRecordActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/resolve-record-action-input.util';
import { buildWorkflowActorMetadata } from 'src/modules/workflow/workflow-executor/utils/build-workflow-actor-metadata.util';
import { JunctionRelationWriteService } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/services/junction-relation-write.service';
import { extractJunctionRelationWritesOrThrow } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/extract-junction-relation-writes-or-throw.util';

@Injectable()
export class UpdateRecordWorkflowAction implements WorkflowAction<WorkflowUpdateRecordAction> {
  constructor(
    private readonly updateRecordService: UpdateRecordService,
    private readonly findRecordsService: FindRecordsService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly junctionRelationWriteService: JunctionRelationWriteService,
  ) {}

  async execute({
    step,
    context,
    runInfo,
  }: WorkflowActionInput<WorkflowUpdateRecordAction>): Promise<WorkflowActionOutput> {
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

    if (
      !isDefined(workflowActionInput.objectRecordId) ||
      !isValidUuid(workflowActionInput.objectRecordId) ||
      !isDefined(workflowActionInput.objectName)
    ) {
      throw new WorkflowStepExecutorException(
        'Failed to update: Object record ID and name are required',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    const { recordWithoutJunctionRelations, junctionRelationWrites } =
      extractJunctionRelationWritesOrThrow({
        record: workflowActionInput.objectRecord,
        objectMetadataInfo,
        fieldNamesToWrite: workflowActionInput.fieldsToUpdate,
      });

    const {
      formattedRecord: formattedObjectRecord,
      joinColumnNamesByMorphFieldName,
    } = formatWorkflowRecordRelationFields(
      recordWithoutJunctionRelations,
      objectMetadataInfo,
    );

    const filteredObjectRecord = filterValidFieldsInRecord(
      formattedObjectRecord,
      objectMetadataInfo.flatObjectMetadata,
      objectMetadataInfo.flatFieldMetadataMaps,
    );

    const expandedFieldsToUpdate = workflowActionInput.fieldsToUpdate?.flatMap(
      (fieldName) => joinColumnNamesByMorphFieldName[fieldName] ?? [fieldName],
    );

    const filteredFieldsToUpdate = expandedFieldsToUpdate?.filter(
      (fieldName) => fieldName in filteredObjectRecord,
    );

    if (
      filteredFieldsToUpdate?.length === 0 &&
      junctionRelationWrites.length === 0
    ) {
      throw new WorkflowStepExecutorException(
        'Failed to update: No fields to update',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    const executionContext =
      await this.workflowExecutionContextService.getExecutionContext(runInfo);

    const toolOutput = await this.updateRecordService.execute({
      objectName: workflowActionInput.objectName,
      objectRecordId: workflowActionInput.objectRecordId,
      objectRecord: filteredObjectRecord,
      fieldsToUpdate: filteredFieldsToUpdate,
      authContext: executionContext.authContext,
    });

    if (!toolOutput.success) {
      return { error: toolOutput.error || toolOutput.message };
    }

    const junctionOutput =
      await this.junctionRelationWriteService.replaceJunctionRecords({
        junctionRelationWrites: junctionRelationWrites,
        sourceRecordId: workflowActionInput.objectRecordId,
        authContext: executionContext.authContext,
        createdBy: buildWorkflowActorMetadata(executionContext),
      });

    if (!junctionOutput.success) {
      return { error: junctionOutput.error || junctionOutput.message };
    }

    if (isDefined(toolOutput.result)) {
      return { result: toolOutput.result };
    }

    // Only junction records changed, so the update itself returned no record
    const findOutput = await this.findRecordsService.execute({
      objectName: workflowActionInput.objectName,
      filter: { id: { eq: workflowActionInput.objectRecordId } },
      limit: 1,
      authContext: executionContext.authContext,
      shouldBuildEffectiveSelectFields: false,
    });

    if (!findOutput.success) {
      return { error: findOutput.error || findOutput.message };
    }

    return { result: findOutput.result?.records[0] };
  }
}
