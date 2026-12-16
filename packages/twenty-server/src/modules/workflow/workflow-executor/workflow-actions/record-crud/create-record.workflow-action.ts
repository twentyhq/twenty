import { Injectable } from '@nestjs/common';

import { isDefined, resolveInput } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { CreateRecordService } from 'src/engine/core-modules/record-crud/services/create-record.service';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { buildWorkflowActorMetadata } from 'src/modules/workflow/workflow-executor/utils/build-workflow-actor-metadata.util';
import { filterValidFieldsInRecord } from 'src/modules/workflow/workflow-executor/utils/filter-valid-fields-in-record.util';
import { formatWorkflowRecordRelationFields } from 'src/modules/workflow/workflow-executor/utils/format-workflow-record-relation-fields.util';
import { JunctionRelationWriteService } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/services/junction-relation-write.service';
import { extractJunctionRelationWritesOrThrow } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/extract-junction-relation-writes-or-throw.util';
import { findStepOrThrow } from 'src/modules/workflow/workflow-executor/utils/find-step-or-throw.util';
import { convertStepObjectRecordTipTapToMarkdown } from 'src/modules/workflow/workflow-executor/utils/convert-step-object-record-tiptap-to-markdown.util';
import { resolveRichTextMarkdownVariables } from 'src/modules/workflow/workflow-executor/utils/resolve-rich-text-markdown-variables.util';
import { type WorkflowCreateRecordActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/types/workflow-record-crud-action-input.type';

@Injectable()
export class CreateRecordWorkflowAction implements WorkflowAction {
  constructor(
    private readonly createRecordService: CreateRecordService,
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

    const { workspaceId } = runInfo;

    const rawInput = step.settings.input as WorkflowCreateRecordActionInput;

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
    ) as WorkflowCreateRecordActionInput;

    const { recordWithoutJunctionRelations, junctionRelationWrites } =
      extractJunctionRelationWritesOrThrow({
        record: workflowActionInput.objectRecord,
        objectMetadataInfo,
      });

    const { formattedRecord: formattedObjectRecord } =
      formatWorkflowRecordRelationFields(
        recordWithoutJunctionRelations,
        objectMetadataInfo,
      );

    const filteredObjectRecord = filterValidFieldsInRecord(
      formattedObjectRecord,
      objectMetadataInfo.flatObjectMetadata,
      objectMetadataInfo.flatFieldMetadataMaps,
    );

    const executionContext =
      await this.workflowExecutionContextService.getExecutionContext(runInfo);

    const createdBy = buildWorkflowActorMetadata(executionContext);

    const toolOutput = await this.createRecordService.execute({
      objectName: workflowActionInput.objectName,
      objectRecord: filteredObjectRecord,
      authContext: executionContext.authContext,
      createdBy,
    });

    if (!toolOutput.success || !isDefined(toolOutput.result)) {
      return { error: toolOutput.error || toolOutput.message };
    }

    const junctionOutput =
      await this.junctionRelationWriteService.replaceJunctionRecords({
        junctionRelationWrites,
        sourceRecordId: toolOutput.result.id,
        authContext: executionContext.authContext,
        createdBy,
      });

    if (!junctionOutput.success) {
      return { error: junctionOutput.error || junctionOutput.message };
    }

    return {
      result: toolOutput.result,
    };
  }
}
