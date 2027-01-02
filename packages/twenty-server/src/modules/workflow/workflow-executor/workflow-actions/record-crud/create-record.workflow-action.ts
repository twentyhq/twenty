import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { CreateRecordService } from 'src/engine/core-modules/record-crud/services/create-record.service';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowCreateRecordAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { resolveRecordActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/resolve-record-action-input.util';
import { buildWorkflowActorMetadata } from 'src/modules/workflow/workflow-executor/utils/build-workflow-actor-metadata.util';
import { filterValidFieldsInRecord } from 'src/modules/workflow/workflow-executor/utils/filter-valid-fields-in-record.util';
import { formatWorkflowRecordRelationFields } from 'src/modules/workflow/workflow-executor/utils/format-workflow-record-relation-fields.util';
import { JunctionRelationWriteService } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/services/junction-relation-write.service';
import { extractJunctionRelationWritesOrThrow } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/extract-junction-relation-writes-or-throw.util';

@Injectable()
export class CreateRecordWorkflowAction implements WorkflowAction<WorkflowCreateRecordAction> {
  constructor(
    private readonly createRecordService: CreateRecordService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly junctionRelationWriteService: JunctionRelationWriteService,
  ) {}

  async execute({
    step,
    context,
    runInfo,
  }: WorkflowActionInput<WorkflowCreateRecordAction>): Promise<WorkflowActionOutput> {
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
