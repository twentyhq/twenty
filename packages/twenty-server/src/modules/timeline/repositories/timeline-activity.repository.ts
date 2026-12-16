import { Injectable } from '@nestjs/common';

import chunk from 'lodash.chunk';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { type ObjectRecord } from 'twenty-shared/types';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { Any, In, IsNull, MoreThan, type ObjectLiteral } from 'typeorm';

import { POSTGRESQL_ERROR_CODES } from 'src/engine/workspace-query-executor/constants/postgres-error-codes.constants';
import { objectRecordDiffMerge } from 'src/engine/core-modules/event-emitter/utils/object-record-diff-merge';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type TimelineActivityPayload } from 'src/modules/timeline/types/timeline-activity-payload.type';
import { type LinkedTimelineActivityDeletion } from 'src/modules/timeline/types/linked-timeline-activity-deletion.type';
import { type LinkedTimelineActivityHappensAtSyncUpdate } from 'src/modules/timeline/utils/build-linked-timeline-activity-happens-at-sync-updates.util';
import {
  buildTimelineActivityMergeKey,
  buildTimelineActivityMergeKeyCandidates,
} from 'src/modules/timeline/utils/build-timeline-activity-merge-key.util';
import { parseLinkedTimelineActivityHappensAt } from 'src/modules/timeline/utils/resolve-timeline-activity-happens-at.util';
import { buildTimelineActivityRelatedMorphFieldMetadataName } from 'src/modules/timeline/utils/timeline-activity-related-morph-field-metadata-name-builder.util';

type TimelineActivityPayloadWorkspaceIdAndObjectSingularName = {
  payloads: (Omit<TimelineActivityPayload, 'properties'> & {
    properties: Pick<TimelineActivityPayload['properties'], 'diff'>;
  })[];
  workspaceId: string;
  objectSingularName: string;
};

const ACQUIRE_TIMELINE_ACTIVITY_MERGE_LOCK = `SELECT pg_advisory_xact_lock(hashtextextended("lockName", 0))
   FROM unnest($1::text[]) WITH ORDINALITY AS "locks"("lockName", "ordinality")
   ORDER BY "ordinality"`;

const isForeignKeyViolation = (error: unknown): boolean =>
  (error as Error & { cause?: { code?: unknown } }).cause?.code ===
  POSTGRESQL_ERROR_CODES.FOREIGN_KEY_VIOLATION;

@Injectable()
export class TimelineActivityRepository {
  constructor(private readonly workspaceOrmManager: WorkspaceOrmManager) {}

  async upsertTimelineActivities(
    args: TimelineActivityPayloadWorkspaceIdAndObjectSingularName,
  ) {
    try {
      await this.upsertTimelineActivitiesOnce({
        ...args,
        shouldFilterMissingTargets: false,
      });
    } catch (error) {
      if (!isForeignKeyViolation(error)) {
        throw error;
      }

      await this.upsertTimelineActivitiesOnce({
        ...args,
        shouldFilterMissingTargets: true,
      });
    }
  }

  async updateLinkedTimelineActivitiesHappensAt({
    workspaceId,
    updates,
  }: {
    workspaceId: string;
    updates: LinkedTimelineActivityHappensAtSyncUpdate[];
  }) {
    if (updates.length === 0) {
      return;
    }

    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      for (const update of updates) {
        await this.syncLinkedTimelineActivitiesHappensAtFromSourceRecords(
          update,
        );
      }
    }, authContext);
  }

  async deleteLinkedTimelineActivities({
    workspaceId,
    linkedObjectMetadataId,
    linkedRecordIds,
  }: LinkedTimelineActivityDeletion) {
    if (linkedRecordIds.length === 0) {
      return;
    }

    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      await this.workspaceOrmManager
        .getRepositoryWithoutPermissionChecks<ObjectLiteral>('timelineActivity')
        .delete({
          linkedObjectMetadataId,
          linkedRecordId: Any(linkedRecordIds),
        });
    }, authContext);
  }

  private async syncLinkedTimelineActivitiesHappensAtFromSourceRecords({
    sourceObjectNameSingular,
    happensAtFieldName,
    timelineActivityTypeIds,
    linkedRecordIds,
  }: LinkedTimelineActivityHappensAtSyncUpdate) {
    const sourceRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<ObjectLiteral>(
        sourceObjectNameSingular,
      );

    // Queue retries can replay an older event, so read the value from the source row rather than the event snapshot
    const sourceRecords = await sourceRepository.find({
      select: ['id', happensAtFieldName],
      where: { id: In(linkedRecordIds) },
    });

    const happensAtByLinkedRecordId = new Map<string, Date>();

    for (const sourceRecord of sourceRecords) {
      const happensAt = parseLinkedTimelineActivityHappensAt(
        sourceRecord[happensAtFieldName],
      );

      // A cleared timestamp keeps the previously written happensAt
      if (isDefined(happensAt)) {
        happensAtByLinkedRecordId.set(sourceRecord.id, happensAt);
      }
    }

    if (happensAtByLinkedRecordId.size === 0) {
      return;
    }

    const timelineActivityRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<ObjectLiteral>(
        'timelineActivity',
      );

    const timelineActivities = await timelineActivityRepository.find({
      select: ['id', 'linkedRecordId', 'happensAt'],
      where: {
        linkedRecordId: In([...happensAtByLinkedRecordId.keys()]),
        timelineActivityTypeId: In(timelineActivityTypeIds),
      },
    });

    const updateInputs = timelineActivities.flatMap((timelineActivity) => {
      const happensAt = happensAtByLinkedRecordId.get(
        timelineActivity.linkedRecordId,
      );

      if (
        !isDefined(happensAt) ||
        new Date(timelineActivity.happensAt).getTime() === happensAt.getTime()
      ) {
        return [];
      }

      return [{ criteria: timelineActivity.id, partialEntity: { happensAt } }];
    });

    for (const updateInputsChunk of chunk(updateInputs, QUERY_MAX_RECORDS)) {
      await timelineActivityRepository.updateMany(updateInputsChunk);
    }
  }

  private async upsertTimelineActivitiesOnce({
    objectSingularName,
    workspaceId,
    payloads,
    shouldFilterMissingTargets,
  }: TimelineActivityPayloadWorkspaceIdAndObjectSingularName & {
    shouldFilterMissingTargets: boolean;
  }) {
    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      async (transactionScope) => {
        await this.acquireMergeLocks({
          transactionScope,
          objectSingularName,
          workspaceId,
          payloads,
        });

        const timelineActivityRepository =
          transactionScope.getRepositoryWithoutPermissionChecks<ObjectLiteral>(
            'timelineActivity',
          );

        const recentTimelineActivities =
          await this.findRecentTimelineActivities({
            timelineActivityRepository,
            objectSingularName,
            payloads,
          });

        const payloadsToInsert: TimelineActivityPayloadWorkspaceIdAndObjectSingularName['payloads'] =
          [];
        const mergesToApply: {
          id: string;
          properties: Partial<ObjectRecord>;
          workspaceMemberId: string | undefined;
          timelineActivityTypeSnapshot?: TimelineActivityPayload['timelineActivityTypeSnapshot'];
        }[] = [];

        const timelineActivityPropertyName =
          this.getTimelineActivityPropertyName(objectSingularName);

        // The recent window is not capped in size, so bucket it once for constant-time matching
        const recentTimelineActivitiesByMergeKey = new Map<
          string,
          (typeof recentTimelineActivities)[number][]
        >();

        for (const timelineActivity of recentTimelineActivities) {
          const mergeKey = buildTimelineActivityMergeKey({
            recordId: timelineActivity[timelineActivityPropertyName],
            workspaceMemberId: timelineActivity.workspaceMemberId,
            actor: timelineActivity.createdBy,
            timelineActivityTypeId: timelineActivity.timelineActivityTypeId,
            timelineActivityTypeSnapshot:
              timelineActivity.timelineActivityTypeSnapshot,
          });

          const bucket = recentTimelineActivitiesByMergeKey.get(mergeKey);

          if (isDefined(bucket)) {
            bucket.push(timelineActivity);
          } else {
            recentTimelineActivitiesByMergeKey.set(mergeKey, [
              timelineActivity,
            ]);
          }
        }

        for (const payload of payloads) {
          const recentTimelineActivity =
            buildTimelineActivityMergeKeyCandidates({
              recordId: payload.recordId,
              workspaceMemberId: payload.workspaceMemberId,
              actor: payload.actor,
              timelineActivityTypeId: payload.timelineActivityTypeId,
              timelineActivityTypeSnapshot:
                payload.timelineActivityTypeSnapshot,
            })
              .flatMap(
                (mergeKey) =>
                  recentTimelineActivitiesByMergeKey.get(mergeKey) ?? [],
              )
              .find(
                (timelineActivity) =>
                  (timelineActivity.linkedRecordId ?? null) ===
                  (payload.linkedRecordId ?? null),
              );

          if (isDefined(recentTimelineActivity)) {
            mergesToApply.push({
              id: recentTimelineActivity.id,
              properties: objectRecordDiffMerge(
                recentTimelineActivity.properties,
                payload.properties,
              ),
              workspaceMemberId: payload.workspaceMemberId,
              ...(!isDefined(
                recentTimelineActivity.timelineActivityTypeSnapshot,
              ) && {
                timelineActivityTypeSnapshot:
                  payload.timelineActivityTypeSnapshot,
              }),
            });
          } else {
            payloadsToInsert.push(payload);
          }
        }

        const insertablePayloads = shouldFilterMissingTargets
          ? await this.filterPayloadsWithExistingTarget({
              transactionScope,
              objectSingularName,
              payloads: payloadsToInsert,
            })
          : payloadsToInsert;

        await Promise.all([
          this.updateTimelineActivities({
            timelineActivityRepository,
            merges: mergesToApply,
          }),
          this.insertTimelineActivities({
            timelineActivityRepository,
            objectSingularName,
            payloads: insertablePayloads,
          }),
        ]);
      },
      authContext,
    );
  }

  private async filterPayloadsWithExistingTarget({
    transactionScope,
    objectSingularName,
    payloads,
  }: {
    transactionScope: WorkspaceTransactionScope;
    objectSingularName: string;
    payloads: TimelineActivityPayloadWorkspaceIdAndObjectSingularName['payloads'];
  }) {
    if (payloads.length === 0) {
      return payloads;
    }

    const targetRepository =
      transactionScope.getRepositoryWithoutPermissionChecks<ObjectLiteral>(
        objectSingularName,
      );

    const existingRecords = await targetRepository.find({
      select: ['id'],
      where: { id: In(payloads.map((payload) => payload.recordId)) },
      withDeleted: true,
    });

    const existingRecordIds = new Set(
      existingRecords.map((record) => record.id),
    );

    return payloads.filter((payload) =>
      existingRecordIds.has(payload.recordId),
    );
  }

  private async acquireMergeLocks({
    transactionScope,
    objectSingularName,
    workspaceId,
    payloads,
  }: {
    transactionScope: WorkspaceTransactionScope;
    objectSingularName: string;
    workspaceId: string;
    payloads: TimelineActivityPayloadWorkspaceIdAndObjectSingularName['payloads'];
  }) {
    const lockNames = [
      ...new Set(
        payloads.map((payload) =>
          JSON.stringify([
            'timeline-activity-merge',
            workspaceId,
            objectSingularName,
            payload.recordId,
            payload.workspaceMemberId ?? null,
            payload.timelineActivityTypeId,
            payload.linkedRecordId ?? null,
          ]),
        ),
      ),
    ].sort();

    await transactionScope.executeRawQuery(
      ACQUIRE_TIMELINE_ACTIVITY_MERGE_LOCK,
      [lockNames],
    );
  }

  private async findRecentTimelineActivities({
    timelineActivityRepository,
    objectSingularName,
    payloads,
  }: {
    timelineActivityRepository: WorkspaceRepository<ObjectLiteral>;
    objectSingularName: string;
    payloads: TimelineActivityPayloadWorkspaceIdAndObjectSingularName['payloads'];
  }) {
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

    const timelineActivityPropertyName =
      this.getTimelineActivityPropertyName(objectSingularName);

    const whereConditions: Record<string, unknown> = {
      [timelineActivityPropertyName]: In(
        payloads.map((payload) => payload.recordId),
      ),
      createdAt: MoreThan(tenMinutesAgo),
    };

    const linkedRecordIds = payloads.map((payload) => payload.linkedRecordId);

    if (linkedRecordIds.every(isDefined)) {
      whereConditions.linkedRecordId = In(linkedRecordIds);
    }

    const workspaceMemberIds = [
      ...new Set(
        payloads
          .map((payload) => payload.workspaceMemberId)
          .filter(isNonEmptyString),
      ),
    ];

    // SQL IN (NULL) never matches, so rows without a workspace member need their own IS NULL branch
    const authorConditions = [
      ...(workspaceMemberIds.length > 0
        ? [{ workspaceMemberId: In(workspaceMemberIds) }]
        : []),
      ...(payloads.some(
        (payload) => !isNonEmptyString(payload.workspaceMemberId),
      )
        ? [{ workspaceMemberId: IsNull() }]
        : []),
    ];

    // Every candidate is needed: a single row would let only one payload of a multi-record batch merge
    return await timelineActivityRepository.find({
      where: authorConditions.map((authorCondition) => ({
        ...whereConditions,
        ...authorCondition,
        timelineActivityTypeId: In(
          payloads.map((payload) => payload.timelineActivityTypeId),
        ),
      })),
      order: { createdAt: 'DESC' },
    });
  }

  public async insertTimelineActivities({
    timelineActivityRepository,
    objectSingularName,
    payloads,
  }: {
    timelineActivityRepository: WorkspaceRepository<ObjectLiteral>;
    objectSingularName: string;
    payloads: TimelineActivityPayloadWorkspaceIdAndObjectSingularName['payloads'];
  }) {
    if (payloads.length === 0) {
      return;
    }

    const timelineActivityPropertyName =
      this.getTimelineActivityPropertyName(objectSingularName);

    return timelineActivityRepository.insert(
      payloads.map((payload) => ({
        happensAt: payload.happensAt,
        timelineActivityTypeId: payload.timelineActivityTypeId,
        timelineActivityTypeSnapshot: payload.timelineActivityTypeSnapshot,
        properties: payload.properties,
        workspaceMemberId: payload.workspaceMemberId,
        ...(isDefined(payload.actor) && { createdBy: payload.actor }),
        [timelineActivityPropertyName]: payload.recordId,
        linkedRecordCachedName: payload.linkedRecordCachedName ?? '',
        linkedRecordId: payload.linkedRecordId,
        linkedObjectMetadataId: payload.linkedObjectMetadataId,
      })),
    );
  }

  private async updateTimelineActivities({
    timelineActivityRepository,
    merges,
  }: {
    timelineActivityRepository: WorkspaceRepository<ObjectLiteral>;
    merges: {
      id: string;
      properties: Partial<ObjectRecord>;
      workspaceMemberId: string | undefined;
      timelineActivityTypeSnapshot?: TimelineActivityPayload['timelineActivityTypeSnapshot'];
    }[];
  }) {
    if (merges.length === 0) {
      return;
    }

    const updateInputs = merges.map(
      ({
        id,
        properties,
        workspaceMemberId,
        timelineActivityTypeSnapshot,
      }) => ({
        criteria: id,
        partialEntity: {
          properties,
          workspaceMemberId,
          ...(isDefined(timelineActivityTypeSnapshot) && {
            timelineActivityTypeSnapshot,
          }),
        },
      }),
    );

    for (const updateInputsChunk of chunk(updateInputs, QUERY_MAX_RECORDS)) {
      await timelineActivityRepository.updateMany(updateInputsChunk);
    }
  }

  private getTimelineActivityPropertyName(objectSingularName: string) {
    return `${buildTimelineActivityRelatedMorphFieldMetadataName(objectSingularName)}Id`;
  }
}
