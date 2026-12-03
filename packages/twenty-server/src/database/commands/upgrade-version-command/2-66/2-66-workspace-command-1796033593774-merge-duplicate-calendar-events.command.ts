import { isString } from '@sniptt/guards';
import chunk from 'lodash.chunk';
import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { type CalendarEventDuplicatePair } from 'src/database/commands/upgrade-version-command/2-66/types/calendar-event-duplicate-pair.type';
import { type CalendarEventForeignKeyWithoutIndex } from 'src/database/commands/upgrade-version-command/2-66/types/calendar-event-foreign-key-without-index.type';
import { buildCalendarEventDuplicatePairsQuery } from 'src/database/commands/upgrade-version-command/2-66/utils/build-calendar-event-duplicate-pairs-query.util';
import { buildCalendarEventForeignKeysWithoutIndexQuery } from 'src/database/commands/upgrade-version-command/2-66/utils/build-calendar-event-foreign-keys-without-index-query.util';
import { buildDeleteRecordsByCalendarEventIdsQuery } from 'src/database/commands/upgrade-version-command/2-66/utils/build-delete-records-by-calendar-event-ids-query.util';
import { buildLockCalendarEventsQuery } from 'src/database/commands/upgrade-version-command/2-66/utils/build-lock-calendar-events-query.util';
import { buildMoveMissingParticipantsToKeptCalendarEventsQuery } from 'src/database/commands/upgrade-version-command/2-66/utils/build-move-missing-participants-to-kept-calendar-events-query.util';
import { buildMoveMissingTargetsToKeptCalendarEventsQuery } from 'src/database/commands/upgrade-version-command/2-66/utils/build-move-missing-targets-to-kept-calendar-events-query.util';
import { buildMoveRecordsToKeptCalendarEventsQuery } from 'src/database/commands/upgrade-version-command/2-66/utils/build-move-records-to-kept-calendar-events-query.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { RecordAccessGroupInMemoryPlanExecutorService } from 'src/engine/permissions/internal/access-group/services/record-access-group-in-memory-plan-executor.service';
import { RecordAccessGroupPlanService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan.service';
import { buildRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-plan-steps.util';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { type CalendarEventWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-event.workspace-entity';

const MERGE_BATCH_SIZE = 1_000;

const TEMPORARY_INDEX_NAME_PREFIX = 'IDX_TMP_MERGE_CALENDAR_EVENTS_';

const SHARING_PROVIDERS = [
  ConnectedAccountProvider.GOOGLE,
  ConnectedAccountProvider.MICROSOFT,
];

const REQUIRED_OBJECT_UNIVERSAL_IDENTIFIERS = [
  STANDARD_OBJECTS.calendarEvent.universalIdentifier,
  STANDARD_OBJECTS.calendarChannelEventAssociation.universalIdentifier,
  STANDARD_OBJECTS.calendarEventParticipant.universalIdentifier,
  STANDARD_OBJECTS.calendarEventTarget.universalIdentifier,
  STANDARD_OBJECTS.callRecording.universalIdentifier,
  STANDARD_OBJECTS.timelineActivity.universalIdentifier,
];

@RegisteredWorkspaceCommand('2.66.0', 1796033593774)
@Command({
  name: 'upgrade:2-66:merge-duplicate-calendar-events',
  description:
    'Merge calendar events synced once per channel into one shared event, without emitting record events',
})
export class MergeDuplicateCalendarEventsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly recordAccessGroupInMemoryPlanExecutorService: RecordAccessGroupInMemoryPlanExecutorService,
    private readonly recordAccessGroupPlanService: RecordAccessGroupPlanService,
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
    @InjectWorkspaceScopedRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: WorkspaceScopedRepository<CalendarChannelEntity>,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
    dataSource,
  }: RunOnWorkspaceArgs): Promise<void> {
    if (!isDefined(dataSource)) {
      this.logger.warn(
        `Skipping calendar event merge for workspace ${workspaceId}: no workspace data source`,
      );

      return;
    }

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    const hasRequiredObjects = REQUIRED_OBJECT_UNIVERSAL_IDENTIFIERS.every(
      (universalIdentifier) =>
        isDefined(
          findFlatEntityByUniversalIdentifier<FlatObjectMetadata>({
            flatEntityMaps: flatObjectMetadataMaps,
            universalIdentifier,
          }),
        ),
    );

    if (!hasRequiredObjects) {
      this.logger.warn(
        `Skipping calendar event merge for workspace ${workspaceId}: calendar objects not found`,
      );

      return;
    }

    const calendarChannels = (
      await this.calendarChannelRepository.find(workspaceId, {
        relations: { connectedAccount: true },
      })
    ).filter(({ connectedAccount }) =>
      SHARING_PROVIDERS.includes(connectedAccount.provider),
    );

    const hasChannelsSharingAProvider = SHARING_PROVIDERS.some(
      (provider) =>
        calendarChannels.filter(
          ({ connectedAccount }) => connectedAccount.provider === provider,
        ).length > 1,
    );

    if (!hasChannelsSharingAProvider) {
      return;
    }

    const schemaName = getWorkspaceSchemaName(workspaceId);

    const duplicatePairs = await dataSource.query<CalendarEventDuplicatePair[]>(
      buildCalendarEventDuplicatePairsQuery(schemaName),
      [
        calendarChannels.map(({ id }) => id),
        calendarChannels.map(
          ({ connectedAccount }) => connectedAccount.provider,
        ),
      ],
    );

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Would merge ${duplicatePairs.length} duplicate calendar events for workspace ${workspaceId}`,
      );

      return;
    }

    if (duplicatePairs.length === 0) {
      return;
    }

    const temporaryIndexes = (
      await dataSource.query<CalendarEventForeignKeyWithoutIndex[]>(
        buildCalendarEventForeignKeysWithoutIndexQuery(schemaName),
        [TEMPORARY_INDEX_NAME_PREFIX],
      )
    ).map(({ foreignKeyId, tableName, columnName }) => ({
      tableName,
      index: {
        name: `${TEMPORARY_INDEX_NAME_PREFIX}${foreignKeyId}`,
        columns: [columnName],
      },
    }));

    const mergedDuplicateCounts: number[] = [];
    const queryRunner = dataSource.createQueryRunner();

    await queryRunner.connect();

    try {
      for (const { tableName, index } of temporaryIndexes) {
        const indexNameLeftByAnInterruptedRun = index.name;

        await this.workspaceSchemaManagerService.indexManager.dropIndex({
          queryRunner,
          schemaName,
          indexName: indexNameLeftByAnInterruptedRun,
          concurrently: true,
        });
        await this.workspaceSchemaManagerService.indexManager.createIndex({
          queryRunner,
          schemaName,
          tableName,
          index,
          concurrently: true,
        });
      }

      for (const batch of chunk(duplicatePairs, MERGE_BATCH_SIZE)) {
        mergedDuplicateCounts.push(
          await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
            (transactionScope) =>
              this.mergeBatch({
                transactionScope,
                workspaceId,
                schemaName,
                flatObjectMetadataMaps,
                duplicatePairs: batch,
              }),
            buildSystemAuthContext(workspaceId),
          ),
        );
      }
    } finally {
      try {
        for (const { index } of temporaryIndexes) {
          await this.workspaceSchemaManagerService.indexManager.dropIndex({
            queryRunner,
            schemaName,
            indexName: index.name,
            concurrently: true,
          });
        }
      } finally {
        await queryRunner.release();
      }
    }

    const mergedDuplicateCount = mergedDuplicateCounts.reduce(
      (total, batchCount) => total + batchCount,
      0,
    );

    this.logger.log(
      `Merged ${mergedDuplicateCount} of ${duplicatePairs.length} duplicate calendar events for workspace ${workspaceId}`,
    );
  }

  private async mergeBatch({
    transactionScope,
    workspaceId,
    schemaName,
    flatObjectMetadataMaps,
    duplicatePairs,
  }: {
    transactionScope: WorkspaceTransactionScope;
    workspaceId: string;
    schemaName: string;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    duplicatePairs: CalendarEventDuplicatePair[];
  }): Promise<number> {
    const calendarEventIdsStillPresent = new Set(
      await this.executeQueryReturningIds({
        transactionScope,
        query: buildLockCalendarEventsQuery(schemaName),
        parameters: [
          [
            ...new Set(
              duplicatePairs.flatMap(({ duplicateId, keeperId }) => [
                duplicateId,
                keeperId,
              ]),
            ),
          ],
        ],
      }),
    );
    const duplicatePairsStillPresent = duplicatePairs.filter(
      ({ duplicateId, keeperId }) =>
        calendarEventIdsStillPresent.has(duplicateId) &&
        calendarEventIdsStillPresent.has(keeperId),
    );

    if (duplicatePairsStillPresent.length === 0) {
      return 0;
    }

    const duplicateIds = duplicatePairsStillPresent.map(
      ({ duplicateId }) => duplicateId,
    );
    const keeperIds = duplicatePairsStillPresent.map(
      ({ keeperId }) => keeperId,
    );

    const movedAssociationIds = await this.executeQueryReturningIds({
      transactionScope,
      query: buildMoveRecordsToKeptCalendarEventsQuery({
        schemaName,
        tableName: 'calendarChannelEventAssociation',
      }),
      parameters: [duplicateIds, keeperIds],
    });
    const movedParticipantIds = await this.executeQueryReturningIds({
      transactionScope,
      query: buildMoveMissingParticipantsToKeptCalendarEventsQuery(schemaName),
      parameters: [duplicateIds, keeperIds],
    });
    const movedTargetIds = await this.executeQueryReturningIds({
      transactionScope,
      query: buildMoveMissingTargetsToKeptCalendarEventsQuery(schemaName),
      parameters: [duplicateIds, keeperIds],
    });
    const movedCallRecordingIds = await this.executeQueryReturningIds({
      transactionScope,
      query: buildMoveRecordsToKeptCalendarEventsQuery({
        schemaName,
        tableName: 'callRecording',
      }),
      parameters: [duplicateIds, keeperIds],
    });

    await transactionScope.executeRawQuery(
      buildDeleteRecordsByCalendarEventIdsQuery({
        schemaName,
        tableName: 'timelineActivity',
        calendarEventIdColumnName: 'linkedRecordId',
      }),
      [duplicateIds],
    );
    await transactionScope.executeRawQuery(
      buildDeleteRecordsByCalendarEventIdsQuery({
        schemaName,
        tableName: 'calendarEventParticipant',
        calendarEventIdColumnName: 'calendarEventId',
      }),
      [duplicateIds],
    );
    await transactionScope.executeRawQuery(
      buildDeleteRecordsByCalendarEventIdsQuery({
        schemaName,
        tableName: 'calendarEventTarget',
        calendarEventIdColumnName: 'calendarEventId',
      }),
      [duplicateIds],
    );

    const recordStockReleasingCalendarEventRepository =
      transactionScope.getRepositoryWithoutPermissionChecks<CalendarEventWorkspaceEntity>(
        'calendarEvent',
        { shouldSkipEventEmission: true },
      );

    await recordStockReleasingCalendarEventRepository.delete(duplicateIds);

    const accessGroupStepsSkippedOnLockedRecords =
      await this.recordAccessGroupInMemoryPlanExecutorService.executePlan({
        workspaceId,
        steps: buildRecordPlanSteps(
          [
            {
              universalIdentifier:
                STANDARD_OBJECTS.calendarEvent.universalIdentifier,
              recordIds: [...new Set(keeperIds)],
            },
            {
              universalIdentifier:
                STANDARD_OBJECTS.calendarChannelEventAssociation
                  .universalIdentifier,
              recordIds: movedAssociationIds,
            },
            {
              universalIdentifier:
                STANDARD_OBJECTS.calendarEventParticipant.universalIdentifier,
              recordIds: movedParticipantIds,
            },
            {
              universalIdentifier:
                STANDARD_OBJECTS.calendarEventTarget.universalIdentifier,
              recordIds: movedTargetIds,
            },
            {
              universalIdentifier:
                STANDARD_OBJECTS.callRecording.universalIdentifier,
              recordIds: movedCallRecordingIds,
            },
          ].map(({ universalIdentifier, recordIds }) => ({
            objectMetadataId:
              findFlatEntityByUniversalIdentifierOrThrow<FlatObjectMetadata>({
                flatEntityMaps: flatObjectMetadataMaps,
                universalIdentifier,
              }).id,
            recordIds,
          })),
        ),
        transactionScope,
        maxRecordsPerStep: Infinity,
      });

    transactionScope.afterCommit(() =>
      this.recordAccessGroupPlanService.persistPlan({
        workspaceId,
        steps: accessGroupStepsSkippedOnLockedRecords,
      }),
    );

    return duplicatePairsStillPresent.length;
  }

  private async executeQueryReturningIds({
    transactionScope,
    query,
    parameters,
  }: {
    transactionScope: WorkspaceTransactionScope;
    query: string;
    parameters: string[][];
  }): Promise<string[]> {
    const rows = await transactionScope.executeRawQuery(query, parameters);

    return rows.map(({ id }) => id).filter(isString);
  }
}
