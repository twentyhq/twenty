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
import { buildRecordComputePlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-compute-plan-steps.util';
import { computeAccessGroupPropagationRecordCounts } from 'src/engine/permissions/internal/access-group/utils/compute-access-group-propagation-record-counts.util';
import { areRecordAccessGroupComputesAlreadyPlanned } from 'src/engine/permissions/internal/access-group/utils/are-record-access-group-computes-already-planned.util';
import { RecordAccessGroupRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-access-group.repository';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';
import { DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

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
      AccessGroupComputePlanStep,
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
          waitingObjectMetadataIds: waitingComputePayloads.flatMap(
            ({ objectComputes }) =>
              objectComputes
                .filter(
                  ({ isComputed, accessGroupIdChanges, recordIds }) =>
                    !isComputed &&
                    !isDefined(accessGroupIdChanges) &&
                    !isDefined(recordIds),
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
        objectComputes: stepsToPersist.map((step) => ({
          ...step,
          plannedRecordCount:
            recordCountByObjectMetadataId.get(step.objectMetadataId) ?? 0,
          computedRecordCount: 0,
          isComputed: false,
        })),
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

    await this.persistPlan({ workspaceId, objectComputes: recordSteps });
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
        updatePayload: ({ objectComputes }) => ({
          objectComputes: [...objectComputes, ...steps],
        }),
      },
    );
  }

  async resetLockedRetryExhaustion(workspaceId: string): Promise<void> {
    await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
      {
        workspaceId,
        name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        updatePayload: ({ objectComputes }) => ({
          objectComputes: objectComputes.map(
            ({ isLockedRetryExhausted: _isLockedRetryExhausted, ...step }) =>
              step,
          ),
        }),
      },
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
    await this.updateNextObjectCompute({
      workspaceId,
      updateObjectCompute: (objectCompute) => ({
        ...objectCompute,
        computedRecordCount: objectCompute.computedRecordCount + recordCount,
        afterRecordId,
      }),
    });
  }

  async completeNextObjectCompute(workspaceId: string): Promise<void> {
    await this.updateNextObjectCompute({
      workspaceId,
      updateObjectCompute: (objectCompute) => ({
        ...objectCompute,
        isComputed: true,
      }),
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

    const ruleChangePayloads = computePayloads.filter(({ objectComputes }) =>
      objectComputes.some(({ recordIds }) => !isDefined(recordIds)),
    );

    return {
      ...computeAccessGroupPropagationRecordCounts(
        ruleChangePayloads.flatMap(({ objectComputes }) =>
          objectComputes.filter(({ recordIds }) => !isDefined(recordIds)),
        ),
      ),
      isInProgress: isNonEmptyArray(ruleChangePayloads),
    };
  }

  private async persistPlan({
    workspaceId,
    objectComputes,
  }: {
    workspaceId: string;
    objectComputes: AccessGroupComputePlanStep[];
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
            payload: { objectComputes },
          },
        ],
        queryRunner,
      });
    } finally {
      await queryRunner.release();
    }

    await this.deferredWorkspaceOperationRunnerService.enqueue(workspaceId);
  }

  private async updateNextObjectCompute({
    workspaceId,
    updateObjectCompute,
  }: {
    workspaceId: string;
    updateObjectCompute: (
      objectCompute: AccessGroupComputePlanStep,
    ) => AccessGroupComputePlanStep;
  }): Promise<void> {
    await this.deferredWorkspaceOperationRunnerService.updateInProgressOperationPayload(
      {
        workspaceId,
        name: COMPUTE_RECORD_ACCESS_GROUP_IDS_OPERATION_NAME,
        updatePayload: ({ objectComputes }) => {
          const nextObjectComputeIndex = objectComputes.findIndex(
            ({ isComputed, isLockedRetryExhausted }) =>
              !isComputed && !isLockedRetryExhausted,
          );

          return {
            objectComputes: objectComputes
              .map((objectCompute, index) =>
                index === nextObjectComputeIndex
                  ? updateObjectCompute(objectCompute)
                  : objectCompute,
              )
              .filter(
                ({ isComputed, recordIds }) =>
                  !isComputed || !isDefined(recordIds),
              ),
          };
        },
      },
    );
  }
}
