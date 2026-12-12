/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { RecordAccessGroupMetadataMapsService } from 'src/engine/permissions/internal/access-group/services/record-access-group-metadata-maps.service';
import { COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME } from 'src/engine/permissions/internal/access-group/constants/compute-record-access-group-ids-operation-name.constant';
import { type RecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-step.type';
import { type AccessGroupPropagationProgress } from 'src/engine/permissions/internal/access-group/types/access-group-propagation-progress.type';
import { type RecordAccessGroupPlanObjectStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-object-step.type';
import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import { isObjectRestrictedByRecordAccessGroups } from 'src/engine/permissions/internal/access-group/utils/is-object-restricted-by-record-access-groups.util';
import { computeAccessGroupPropagationRecordCounts } from 'src/engine/permissions/internal/access-group/utils/compute-access-group-propagation-record-counts.util';
import { areRecordAccessGroupComputesAlreadyPlanned } from 'src/engine/permissions/internal/access-group/utils/are-record-access-group-computes-already-planned.util';
import { type RecordAccessGroupInMemoryPlanStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-in-memory-plan-step.type';
import { RecordAccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-access-group.repository';
import { RecordAccessGroupPlanBuilderService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan-builder.service';
import { buildLockedRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-locked-record-plan-steps.util';
import { isRecordAccessGroupPlanStepPending } from 'src/engine/permissions/internal/access-group/utils/is-record-access-group-plan-step-pending.util';
import { resetRecordAccessGroupPlanStepLockedRetry } from 'src/engine/permissions/internal/access-group/utils/reset-record-access-group-plan-step-locked-retry.util';
import { updateNextRecordAccessGroupPlanStep } from 'src/engine/permissions/internal/access-group/utils/update-next-record-access-group-plan-step.util';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const buildRecordAccessGroupPlanLockKey = (workspaceId: string) =>
  `access-group-propagation-plan:${workspaceId}`;

@Injectable()
export class RecordAccessGroupPlanService {
  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    private readonly cacheLockService: CacheLockService,
    private readonly deferredWorkspaceOperationRunnerService: DeferredWorkspaceOperationRunnerService,
    private readonly recordAccessGroupMetadataMapsService: RecordAccessGroupMetadataMapsService,
    private readonly recordAccessGroupRepository: RecordAccessGroupRepository,
    private readonly metricsService: MetricsService,
    private readonly recordAccessGroupPlanBuilderService: RecordAccessGroupPlanBuilderService,
  ) {}

  async persistRuleChangePlan({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: Pick<
      RecordAccessGroupPlanObjectStep,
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
            payload.steps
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
      await this.insertPlanRow({
        workspaceId,
        steps: stepsToPersist.map((step) => ({
          type: 'object' as const,
          ...step,
          plannedRecordCount:
            recordCountByObjectMetadataId.get(step.objectMetadataId) ?? 0,
          computedRecordCount: 0,
          isComputed: false,
        })),
      });
    }, buildRecordAccessGroupPlanLockKey(workspaceId));
  }

  async persistPlan({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: RecordAccessGroupInMemoryPlanStep[];
  }): Promise<void> {
    const metadataMaps =
      await this.recordAccessGroupMetadataMapsService.find(workspaceId);
    const stepsToPersist: RecordAccessGroupPlanRecordStep[] = steps
      .filter(({ objectMetadataId }) =>
        isObjectRestrictedByRecordAccessGroups({
          ...metadataMaps,
          objectMetadataId,
        }),
      )
      .map(({ writtenRecords: _writtenRecords, ...step }) => step);

    if (!isNonEmptyArray(stepsToPersist)) {
      return;
    }

    await this.insertPlanRow({ workspaceId, steps: stepsToPersist });

    this.metricsService.incrementCounterBy({
      key: MetricsKeys.AccessGroupRecomputeRecordsQueued,
      amount: stepsToPersist.reduce(
        (recordCount, { recordIds }) => recordCount + recordIds.length,
        0,
      ),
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

    const objectSteps = computePayloads.flatMap(({ steps }) =>
      steps.filter(({ type }) => type === 'object'),
    );

    return {
      ...computeAccessGroupPropagationRecordCounts(objectSteps),
      isInProgress: isNonEmptyArray(objectSteps),
    };
  }

  async resetLockedRetries(workspaceId: string): Promise<void> {
    await this.updateSteps({
      workspaceId,
      updateSteps: (steps) =>
        steps.map(resetRecordAccessGroupPlanStepLockedRetry),
    });
  }

  async findNextStep(
    workspaceId: string,
  ): Promise<RecordAccessGroupPlanStep | undefined> {
    return (await this.findSteps(workspaceId)).find(
      isRecordAccessGroupPlanStepPending,
    );
  }

  async trackRecordStepProgress({
    workspaceId,
    step,
    changedRecordIds,
    lockedRecordIds,
  }: {
    workspaceId: string;
    step: RecordAccessGroupPlanRecordStep;
    changedRecordIds: string[];
    lockedRecordIds: string[];
  }): Promise<void> {
    const stepsToAdd = [
      ...(await this.recordAccessGroupPlanBuilderService.buildNextSteps({
        workspaceId,
        step,
        changedRecordIds,
      })),
      ...buildLockedRecordPlanSteps({
        objectMetadataId: step.objectMetadataId,
        lockedRecordIds,
        fromRelatedObjectMetadataIds: step.fromRelatedObjectMetadataIds,
        attemptCount: (step.lockedRetry?.attemptCount ?? 0) + 1,
      }),
    ];

    if (!isNonEmptyArray(stepsToAdd)) {
      return;
    }

    await this.updateSteps({
      workspaceId,
      updateSteps: (steps) => [...steps, ...stepsToAdd],
    });
  }

  async trackObjectStepProgress({
    workspaceId,
    objectMetadataId,
    recordIds,
    lockedRecordIds,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    recordIds: string[];
    lockedRecordIds: string[];
  }): Promise<void> {
    const lockedRecordSteps = buildLockedRecordPlanSteps({
      objectMetadataId,
      lockedRecordIds,
      fromRelatedObjectMetadataIds: [],
      attemptCount: 1,
    });

    await this.updateSteps({
      workspaceId,
      updateSteps: (steps) => [
        ...updateNextRecordAccessGroupPlanStep({
          steps,
          updateStep: (step) =>
            step.type === 'object'
              ? {
                  ...step,
                  computedRecordCount:
                    step.computedRecordCount + recordIds.length,
                  afterRecordId: recordIds[recordIds.length - 1],
                }
              : step,
        }),
        ...lockedRecordSteps,
      ],
    });
  }

  async completeNextStep(workspaceId: string): Promise<void> {
    await this.updateSteps({
      workspaceId,
      updateSteps: (steps) =>
        updateNextRecordAccessGroupPlanStep({
          steps,
          updateStep: (step) => ({ ...step, isComputed: true }),
        }).filter((step) => !(step.type === 'record' && step.isComputed)),
    });
  }

  async countExhaustedLockedRecords(workspaceId: string): Promise<number> {
    return (await this.findSteps(workspaceId)).reduce(
      (recordCount, step) =>
        step.type === 'record' && step.lockedRetry?.isExhausted
          ? recordCount + step.recordIds.length
          : recordCount,
      0,
    );
  }

  private async findSteps(
    workspaceId: string,
  ): Promise<RecordAccessGroupPlanStep[]> {
    const payload =
      await this.deferredWorkspaceOperationRunnerService.findInProgressOperationPayload(
        { workspaceId, name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME },
      );

    return isDefined(payload) ? payload.steps : [];
  }

  private async updateSteps({
    workspaceId,
    updateSteps,
  }: {
    workspaceId: string;
    updateSteps: (
      steps: RecordAccessGroupPlanStep[],
    ) => RecordAccessGroupPlanStep[];
  }): Promise<void> {
    await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
      {
        workspaceId,
        name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        updatePayload: ({ steps }) => ({ steps: updateSteps(steps) }),
      },
    );
  }

  private async insertPlanRow({
    workspaceId,
    steps,
  }: {
    workspaceId: string;
    steps: RecordAccessGroupPlanStep[];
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
            payload: { steps },
          },
        ],
        queryRunner,
      });
    } finally {
      await queryRunner.release();
    }

    await this.deferredWorkspaceOperationRunnerService.enqueue(workspaceId);
  }
}
