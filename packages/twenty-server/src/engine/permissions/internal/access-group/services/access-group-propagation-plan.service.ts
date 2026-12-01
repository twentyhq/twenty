/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { RecordAccessGroupMetadataMapsService } from 'src/engine/permissions/internal/access-group/services/record-access-group-metadata-maps.service';
import { COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME } from 'src/engine/permissions/internal/access-group/constants/compute-record-access-group-ids-operation-name.constant';
import { type AccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/access-group-compute-plan-step.type';
import { type AccessGroupPropagationProgress } from 'src/engine/permissions/internal/access-group/types/access-group-propagation-progress.type';
import { getAccessGroupComputePlanSteps } from 'src/engine/permissions/internal/access-group/utils/get-access-group-compute-plan-steps.util';
import { type ObjectAccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/object-access-group-compute-plan-step.type';
import { buildRecordComputePlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-compute-plan-steps.util';
import { computeAccessGroupPropagationRecordCounts } from 'src/engine/permissions/internal/access-group/utils/compute-access-group-propagation-record-counts.util';
import { areRecordAccessGroupComputesAlreadyPlanned } from 'src/engine/permissions/internal/access-group/utils/are-record-access-group-computes-already-planned.util';
import { RecordAccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-access-group.repository';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const MAX_LOCKED_RECORDS_ATTEMPTS = 5;
const LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS = 1_000;

const isPlanStepPending = (step: AccessGroupComputePlanStep) =>
  !step.isComputed &&
  !(step.type === 'records' && step.lockedRetry?.isExhausted);

const buildAccessGroupPropagationPlanLockKey = (workspaceId: string) =>
  `access-group-propagation-plan:${workspaceId}`;

@Injectable()
export class AccessGroupPropagationPlanService {
  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly cacheLockService: CacheLockService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
    private readonly recordAccessGroupMetadataMapsService: RecordAccessGroupMetadataMapsService,
    private readonly recordAccessGroupRepository: RecordAccessGroupRepository,
  ) {}

  async persistPlanSteps({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: Pick<
      ObjectAccessGroupComputePlanStep,
      'objectMetadataId' | 'accessGroupIdChanges'
    >[];
  }): Promise<void> {
    if (!isNonEmptyArray(steps)) {
      return;
    }

    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);

    await this.cacheLockService.withLock(async () => {
      const waitingComputePayloads =
        await this.deferredWorkspaceOperationRunnerService.findOperationPayloads(
          {
            workspaceId,
            name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
            statuses: ['PENDING'],
          },
        );
      const fullStepObjectMetadataIds = steps
        .filter(({ accessGroupIdChanges }) => !isDefined(accessGroupIdChanges))
        .map(({ objectMetadataId }) => objectMetadataId);
      const areFullStepsAlreadyPlanned =
        areRecordAccessGroupComputesAlreadyPlanned({
          waitingObjectMetadataIds: waitingComputePayloads.flatMap((payload) =>
            getAccessGroupComputePlanSteps(payload)
              .filter(
                (step) =>
                  step.type === 'object' &&
                  !step.isComputed &&
                  !isDefined(step.accessGroupIdChanges),
              )
              .map(({ objectMetadataId }) => objectMetadataId),
          ),
          objectMetadataIds: fullStepObjectMetadataIds,
        });
      const stepsToPersist = steps.filter(
        ({ accessGroupIdChanges }) =>
          isDefined(accessGroupIdChanges) || !areFullStepsAlreadyPlanned,
      );

      if (!isNonEmptyArray(stepsToPersist)) {
        return;
      }

      const recordCountByObjectMetadataId =
        await this.recordAccessGroupRepository.estimateRecordCountByObjectMetadataId(
          {
            workspaceId,
            flatObjectMetadatas: [
              ...new Set(
                stepsToPersist.map(({ objectMetadataId }) => objectMetadataId),
              ),
            ]
              .map((objectMetadataId) =>
                findFlatEntityByIdInFlatEntityMaps({
                  flatEntityId: objectMetadataId,
                  flatEntityMaps: metadataMaps.flatObjectMetadataMaps,
                }),
              )
              .filter(isDefined),
          },
        );
      await this.persistPlan({
        workspaceId,
        payload: {
          objectComputes: stepsToPersist.map((step) => ({
            ...step,
            plannedRecordCount:
              recordCountByObjectMetadataId.get(step.objectMetadataId) ?? 0,
            computedRecordCount: 0,
            isComputed: false,
          })),
        },
      });
    }, buildAccessGroupPropagationPlanLockKey(workspaceId));
  }

  async persistRecordSteps({
    workspaceId,
    relatedRecords,
  }: {
    workspaceId: string;
    relatedRecords: RelatedRecords[];
  }): Promise<void> {
    const recordSteps = buildRecordComputePlanSteps(relatedRecords);

    if (!isNonEmptyArray(recordSteps)) {
      return;
    }

    await this.persistPlan({ workspaceId, payload: { steps: recordSteps } });
  }

  async addStepsToInProgressPlan({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: AccessGroupComputePlanStep[];
  }): Promise<void> {
    if (!isNonEmptyArray(steps)) {
      return;
    }

    await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
      {
        workspaceId,
        name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        updatePayload: (payload) => ({
          steps: [...getAccessGroupComputePlanSteps(payload), ...steps],
        }),
      },
    );
  }

  async resetLockedRetryExhaustion(workspaceId: string): Promise<void> {
    await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
      {
        workspaceId,
        name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        updatePayload: (payload) => ({
          steps: getAccessGroupComputePlanSteps(payload).map((step) =>
            step.type === 'records' && isDefined(step.lockedRetry)
              ? {
                  ...step,
                  lockedRetry: {
                    attemptCount: 0,
                    retryAt: Date.now(),
                    isExhausted: false,
                  },
                }
              : step,
          ),
        }),
      },
    );
  }

  async findNextStep(
    workspaceId: string,
  ): Promise<AccessGroupComputePlanStep | undefined> {
    return (await this.findInProgressSteps(workspaceId)).find(
      isPlanStepPending,
    );
  }

  async addLockedRecordSteps({
    workspaceId,
    objectMetadataId,
    lockedRecordIds,
    fromRelatedObjectMetadataIds,
    attemptCount,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    lockedRecordIds: string[];
    fromRelatedObjectMetadataIds: string[];
    attemptCount: number;
  }): Promise<void> {
    const lockedRetry = {
      attemptCount,
      retryAt:
        Date.now() +
        LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS * 2 ** (attemptCount - 1),
      isExhausted: attemptCount >= MAX_LOCKED_RECORDS_ATTEMPTS,
    };

    await this.addStepsToInProgressPlan({
      workspaceId,
      steps: buildRecordComputePlanSteps([
        {
          objectMetadataId,
          recordIds: lockedRecordIds,
          fromRelatedObjectMetadataIds,
        },
      ]).map((step) => ({ ...step, lockedRetry })),
    });
  }

  async countExhaustedLockedRecords(workspaceId: string): Promise<number> {
    return (await this.findInProgressSteps(workspaceId)).reduce(
      (recordCount, step) =>
        step.type === 'records' && step.lockedRetry?.isExhausted
          ? recordCount + step.recordIds.length
          : recordCount,
      0,
    );
  }

  async trackComputedRecords({
    workspaceId,
    recordCount,
    afterRecordId,
  }: {
    workspaceId: string;
    recordCount: number;
    afterRecordId: string;
  }): Promise<void> {
    await this.updateNextStep({
      workspaceId,
      updateStep: (step) =>
        step.type === 'object'
          ? {
              ...step,
              computedRecordCount: step.computedRecordCount + recordCount,
              afterRecordId,
            }
          : step,
    });
  }

  async completeNextStep(workspaceId: string): Promise<void> {
    await this.updateNextStep({
      workspaceId,
      updateStep: (step) => ({ ...step, isComputed: true }),
    });
  }

  async findProgress(
    workspaceId: string,
  ): Promise<AccessGroupPropagationProgress> {
    const computePayloads =
      await this.deferredWorkspaceOperationRunnerService.findOperationPayloads({
        workspaceId,
        name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        statuses: ['PENDING', 'IN_PROGRESS'],
      });

    const ruleChangeSteps = computePayloads
      .map(getAccessGroupComputePlanSteps)
      .filter((steps) => steps.some(({ type }) => type === 'object'));

    return {
      ...computeAccessGroupPropagationRecordCounts(
        ruleChangeSteps.flatMap((steps) =>
          steps.filter(({ type }) => type === 'object'),
        ),
      ),
      isInProgress: isNonEmptyArray(ruleChangeSteps),
    };
  }

  private async findInProgressSteps(
    workspaceId: string,
  ): Promise<AccessGroupComputePlanStep[]> {
    const payload =
      await this.deferredWorkspaceOperationRunnerService.findInProgressOperationPayload(
        {
          workspaceId,
          name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        },
      );

    return isDefined(payload) ? getAccessGroupComputePlanSteps(payload) : [];
  }

  private async persistPlan({
    workspaceId,
    payload,
  }: {
    workspaceId: string;
    payload: DeferredWorkspaceOperationPayload<'compute_recordAccessGroupIds'>;
  }): Promise<void> {
    const queryRunner = this.coreDataSource.createQueryRunner();

    try {
      await this.deferredWorkspaceOperationRunnerService.persist({
        workspaceId,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION.universalIdentifier,
        deferredOperations: [
          {
            name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
            payload,
          },
        ],
        queryRunner,
      });
    } finally {
      await queryRunner.release();
    }

    await this.deferredWorkspaceOperationRunnerService.enqueue(workspaceId);
  }

  private async updateNextStep({
    workspaceId,
    updateStep,
  }: {
    workspaceId: string;
    updateStep: (
      step: AccessGroupComputePlanStep,
    ) => AccessGroupComputePlanStep;
  }): Promise<void> {
    await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
      {
        workspaceId,
        name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        updatePayload: (payload) => {
          const steps = getAccessGroupComputePlanSteps(payload);
          const nextStepIndex = steps.findIndex(isPlanStepPending);

          return {
            steps: steps
              .map((step, index) =>
                index === nextStepIndex ? updateStep(step) : step,
              )
              .filter((step) => !(step.type === 'records' && step.isComputed)),
          };
        },
      },
    );
  }
}
