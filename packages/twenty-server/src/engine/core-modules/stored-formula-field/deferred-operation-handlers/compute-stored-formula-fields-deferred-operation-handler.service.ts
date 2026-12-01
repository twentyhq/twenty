import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { StoredFormulaFieldComputationService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-computation.service';
import { StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { isRecordIdAtOrBefore } from 'src/engine/core-modules/stored-formula-field/utils/is-record-id-at-or-before.util';
import { DeferredWorkspaceOperationHandlerDecorator } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/decorators/deferred-workspace-operation-handler.decorator';
import { type DeferredWorkspaceOperationHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/interfaces/deferred-workspace-operation-handler.interface';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';
import { type DeferredWorkspaceOperationExecutionArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-execution-args.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

@Injectable()
@DeferredWorkspaceOperationHandlerDecorator('compute_storedFormulaFields')
export class ComputeStoredFormulaFieldsDeferredOperationHandlerService implements DeferredWorkspaceOperationHandler<'compute_storedFormulaFields'> {
  readonly metadataNamesToLoad = ['objectMetadata' as const];

  constructor(
    private readonly storedFormulaFieldComputationService: StoredFormulaFieldComputationService,
    private readonly storedFormulaFieldDirtyRecordService: StoredFormulaFieldDirtyRecordService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
  ) {}

  async execute({
    workspaceId,
    payload: {
      objectMetadataId,
      formulaFieldMetadataIds,
      afterRecordId = null,
      writtenThroughRecordId = null,
    },
  }: DeferredWorkspaceOperationExecutionArgs<
    DeferredWorkspaceOperationPayload<'compute_storedFormulaFields'>
  >): Promise<void> {
    // A live run already holding ids may compute them with the formula as it was before this change
    await this.storedFormulaFieldDirtyRecordService.markProcessingRecordsDirty({
      workspaceId,
      objectMetadataId,
    });

    let nextAfterRecordId: string | null = afterRecordId;

    do {
      nextAfterRecordId =
        await this.storedFormulaFieldComputationService.recomputeStoredFormulaFieldsOfNextRecords(
          {
            workspaceId,
            objectMetadataId,
            formulaFieldMetadataIds,
            afterRecordId: nextAfterRecordId,
            previouslyWrittenThroughRecordId: writtenThroughRecordId,
            beforeWritingPage: (pageLastRecordId) =>
              this.recordPageWriteStart({
                workspaceId,
                pageLastRecordId,
                previouslyWrittenThroughRecordId: writtenThroughRecordId,
              }),
          },
        );

      const checkpointRecordId = nextAfterRecordId;

      // A retried operation resumes after the last page it computed
      if (isDefined(checkpointRecordId)) {
        await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
          {
            workspaceId,
            name: 'compute_storedFormulaFields',
            updatePayload: (payload) => ({
              ...payload,
              afterRecordId: checkpointRecordId,
            }),
          },
        );
      }
    } while (isDefined(nextAfterRecordId));

    await this.storedFormulaFieldComputationService.markRelatedRecordReadersDirty(
      {
        workspaceId,
        objectMetadataId,
        formulaFieldMetadataIds,
      },
    );
  }

  // Kept across retries, so a later attempt knows which records a failed one may have written
  private async recordPageWriteStart({
    workspaceId,
    pageLastRecordId,
    previouslyWrittenThroughRecordId,
  }: {
    workspaceId: string;
    pageLastRecordId: string;
    previouslyWrittenThroughRecordId: string | null;
  }): Promise<void> {
    if (
      isDefined(previouslyWrittenThroughRecordId) &&
      isRecordIdAtOrBefore({
        recordId: pageLastRecordId,
        boundRecordId: previouslyWrittenThroughRecordId,
      })
    ) {
      return;
    }

    await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
      {
        workspaceId,
        name: 'compute_storedFormulaFields',
        updatePayload: (payload) => ({
          ...payload,
          writtenThroughRecordId: pageLastRecordId,
        }),
      },
    );
  }
}
