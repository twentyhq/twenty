/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { AccessGroupPropagationPlanService } from 'src/engine/permissions/internal/access-group/services/access-group-propagation-plan.service';
import { RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type AccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/access-group-compute-plan-step.type';
import { type ObjectAccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/object-access-group-compute-plan-step.type';
import { type RecordsAccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/records-access-group-compute-plan-step.type';
import { buildRecordComputePlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-compute-plan-steps.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { DeferredWorkspaceOperationHandlerDecorator } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/decorators/deferred-workspace-operation-handler.decorator';
import { type DeferredWorkspaceOperationHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/interfaces/deferred-workspace-operation-handler.interface';
import { type DeferredWorkspaceOperationExecutionArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation-execution-args.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

@Injectable()
@DeferredWorkspaceOperationHandlerDecorator('compute_recordAccessGroupIds')
export class ComputeRecordAccessGroupIdsDeferredOperationHandlerService implements DeferredWorkspaceOperationHandler<'compute_recordAccessGroupIds'> {
  readonly metadataNamesToLoad = ['objectMetadata' as const];

  constructor(
    private readonly recordAccessGroupComputationService: RecordAccessGroupComputationService,
    private readonly recordAccessGroupPropagationService: RecordAccessGroupPropagationService,
    private readonly accessGroupPropagationPlanService: AccessGroupPropagationPlanService,
  ) {}

  async execute({
    workspaceId,
  }: DeferredWorkspaceOperationExecutionArgs<
    DeferredWorkspaceOperationPayload<'compute_recordAccessGroupIds'>
  >): Promise<void> {
    await this.accessGroupPropagationPlanService.resetLockedRetryExhaustion(
      workspaceId,
    );

    let step =
      await this.accessGroupPropagationPlanService.findNextStep(workspaceId);

    while (isDefined(step)) {
      await this.runStep({ workspaceId, step });
      await this.accessGroupPropagationPlanService.completeNextStep(
        workspaceId,
      );

      step =
        await this.accessGroupPropagationPlanService.findNextStep(workspaceId);
    }

    const exhaustedRecordCount =
      await this.accessGroupPropagationPlanService.countExhaustedLockedRecords(
        workspaceId,
      );

    if (exhaustedRecordCount > 0) {
      throw new PermissionsException(
        `${exhaustedRecordCount} record(s) still locked after every retry, kept in the access group plan`,
        PermissionsExceptionCode.RECORD_PERMISSION_QUERY_FAILED,
      );
    }
  }

  private async runStep({
    workspaceId,
    step,
  }: {
    workspaceId: string;
    step: AccessGroupComputePlanStep;
  }): Promise<void> {
    if (step.type === 'object') {
      await this.runObjectStep({ workspaceId, step });

      return;
    }

    await this.runRecordsStep({ workspaceId, step });
  }

  private async runObjectStep({
    workspaceId,
    step: { objectMetadataId, accessGroupIdChanges, afterRecordId },
  }: {
    workspaceId: string;
    step: ObjectAccessGroupComputePlanStep;
  }): Promise<void> {
    if (isDefined(accessGroupIdChanges)) {
      await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsAffectedByAccessGroupIdChanges(
        {
          workspaceId,
          objectMetadataId,
          afterRecordId: afterRecordId ?? null,
          ...accessGroupIdChanges,
        },
      );

      return;
    }

    await this.recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfAllObjectRecords(
      { workspaceId, objectMetadataId, afterRecordId: afterRecordId ?? null },
    );
  }

  private async runRecordsStep({
    workspaceId,
    step: {
      objectMetadataId,
      recordIds,
      fromRelatedObjectMetadataIds,
      lockedRetry,
    },
  }: {
    workspaceId: string;
    step: RecordsAccessGroupComputePlanStep;
  }): Promise<void> {
    const remainingRetryDelay = (lockedRetry?.retryAt ?? 0) - Date.now();

    if (remainingRetryDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, remainingRetryDelay));
    }

    const { followingRecords, lockedRecordIds } =
      await this.recordAccessGroupPropagationService.recomputeRecordAccessGroupIdsOfRecordsAndFindFollowingRecords(
        {
          workspaceId,
          objectMetadataId,
          recordIds,
          fromRelatedObjectMetadataIds,
        },
      );

    await this.accessGroupPropagationPlanService.addStepsToInProgressPlan({
      workspaceId,
      steps: buildRecordComputePlanSteps(followingRecords),
    });

    if (lockedRecordIds.length > 0) {
      await this.accessGroupPropagationPlanService.addLockedRecordSteps({
        workspaceId,
        objectMetadataId,
        lockedRecordIds,
        fromRelatedObjectMetadataIds,
        attemptCount: (lockedRetry?.attemptCount ?? 0) + 1,
      });
    }
  }
}
