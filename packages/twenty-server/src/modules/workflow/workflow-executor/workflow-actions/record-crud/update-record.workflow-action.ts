import { Injectable } from '@nestjs/common';

import { isDefined, isValidUuid, resolveInput } from 'twenty-shared/utils';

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
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { filterValidFieldsInRecord } from 'src/modules/workflow/workflow-executor/utils/filter-valid-fields-in-record.util';
import { formatWorkflowRecordRelationFields } from 'src/modules/workflow/workflow-executor/utils/format-workflow-record-relation-fields.util';
import { buildWorkflowActorMetadata } from 'src/modules/workflow/workflow-executor/utils/build-workflow-actor-metadata.util';
import { JunctionRelationWriteService } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/services/junction-relation-write.service';
import { extractJunctionRelationWritesOrThrow } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/extract-junction-relation-writes-or-throw.util';
import { findStepOrThrow } from 'src/modules/workflow/workflow-executor/utils/find-step-or-throw.util';
import { convertStepObjectRecordTipTapToMarkdown } from 'src/modules/workflow/workflow-executor/utils/convert-step-object-record-tiptap-to-markdown.util';
import { resolveRichTextMarkdownVariables } from 'src/modules/workflow/workflow-executor/utils/resolve-rich-text-markdown-variables.util';
import { isWorkflowUpdateRecordAction } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/guards/is-workflow-update-record-action.guard';
import { type WorkflowUpdateRecordActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/types/workflow-record-crud-action-input.type';

@Injectable()
export class UpdateRecordWorkflowAction implements WorkflowAction {
  constructor(
    private readonly updateRecordService: UpdateRecordService,
    private readonly findRecordsService: FindRecordsService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly junctionRelationWriteService: JunctionRelationWriteService,
  ) {}

  async execute({
    currentStepId,
    steps,
    context,
    runInfo,
  }: WorkflowActionInput): Promise<WorkflowActionOutput> {
    const step = findStepOrThrow({
      steps,
      stepId: currentStepId,
    });

    if (!isWorkflowUpdateRecordAction(step)) {
      throw new WorkflowStepExecutorException(
        'Step is not an update record action',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    const { workspaceId } = runInfo;

    const rawInput = step.settings.input as WorkflowUpdateRecordActionInput;

    const objectMetadataInfo =
      await this.workflowMetadataReadService.getObjectMetadataInfo(
        rawInput.objectName,
        workspaceId,
      );

    const inputWithRichText = {
      ...rawInput,
      objectRecord: resolveRichTextMarkdownVariables(
        convertStepObjectRecordTipTapToMarkdown(
          rawInput.objectRecord,
          objectMetadataInfo,
        ),
        objectMetadataInfo,
        context,
      ),
    };

    const workflowActionInput = resolveInput(
      inputWithRichText,
      context,
    ) as WorkflowUpdateRecordActionInput;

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
      });

    const junctionRelationWritesToApply = junctionRelationWrites.filter(
      ({ fieldName }) =>
        workflowActionInput.fieldsToUpdate?.includes(fieldName) ?? true,
    );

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
      junctionRelationWritesToApply.length === 0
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
        junctionRelationWrites: junctionRelationWritesToApply,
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
