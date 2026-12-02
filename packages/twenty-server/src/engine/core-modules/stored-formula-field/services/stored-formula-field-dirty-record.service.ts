import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { POP_DIRTY_RECORDS_INTO_PROCESSING_SCRIPT } from 'src/engine/core-modules/stored-formula-field/constants/pop-dirty-records-into-processing-script.constant';
import { RECOMPUTE_DIRTY_STORED_FORMULA_RECORDS_JOB_NAME } from 'src/engine/core-modules/stored-formula-field/constants/recompute-dirty-stored-formula-records-job-name.constant';
import { STORED_FORMULA_FIELD_RECOMPUTE_RUN_TTL_MS } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-recompute-run-ttl-ms.constant';
import { STORED_FORMULA_FIELD_RECOMPUTE_DEBOUNCE_MS } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-recompute-debounce-ms.constant';
import { type RecomputeDirtyStoredFormulaRecordsJobData } from 'src/engine/core-modules/stored-formula-field/types/recompute-dirty-stored-formula-records-job-data.type';
import { type StaleParentRecordKeys } from 'src/engine/core-modules/stored-formula-field/types/stale-parent-record-keys.type';

const PARENT_KEY_SEPARATOR = ':';

@Injectable()
export class StoredFormulaFieldDirtyRecordService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.EngineStoredFormulaField)
    private readonly cacheStorageService: CacheStorageService,
    @InjectMessageQueue(MessageQueue.storedFormulaFieldQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  async markRecordsDirty({
    workspaceId,
    objectMetadataId,
    recordIds,
  }: RecomputeDirtyStoredFormulaRecordsJobData & {
    recordIds: string[];
  }): Promise<void> {
    if (!isNonEmptyArray(recordIds)) {
      return;
    }

    await this.addDirtyRecordIds({ workspaceId, objectMetadataId, recordIds });
    await this.scheduleRecompute({ workspaceId, objectMetadataId });
  }

  // The records pointing to these parents are resolved by the job, so a widely read parent costs its write one set entry
  async markParentRecordsStale({
    workspaceId,
    objectMetadataId,
    joinColumnName,
    parentRecordIds,
  }: RecomputeDirtyStoredFormulaRecordsJobData & {
    joinColumnName: string;
    parentRecordIds: string[];
  }): Promise<void> {
    if (!isNonEmptyArray(parentRecordIds)) {
      return;
    }

    await this.cacheStorageService.setAdd(
      this.getKey({
        prefix: 'stale-parent-keys',
        workspaceId,
        objectMetadataId,
      }),
      parentRecordIds.map(
        (parentRecordId) =>
          `${joinColumnName}${PARENT_KEY_SEPARATOR}${parentRecordId}`,
      ),
    );

    await this.scheduleRecompute({ workspaceId, objectMetadataId });
  }

  // A parent marked again while draining waits in the stale set, so its records are resolved again from the start
  async takeDrainingParentRecordKeys({
    workspaceId,
    objectMetadataId,
    size,
  }: RecomputeDirtyStoredFormulaRecordsJobData & {
    size: number;
  }): Promise<StaleParentRecordKeys> {
    const drainingParentKeysKey = this.getKey({
      prefix: 'draining-parent-keys',
      workspaceId,
      objectMetadataId,
    });
    const drainingCursorKey = this.getKey({
      prefix: 'draining-parent-cursor',
      workspaceId,
      objectMetadataId,
    });
    let parentKeys = await this.cacheStorageService.setMembers(
      drainingParentKeysKey,
    );
    let afterRecordId: string | undefined;

    if (isNonEmptyArray(parentKeys)) {
      afterRecordId =
        await this.cacheStorageService.get<string>(drainingCursorKey);
    } else {
      await this.cacheStorageService.del(drainingCursorKey);
      parentKeys = await this.cacheStorageService.runScript<string[]>({
        script: POP_DIRTY_RECORDS_INTO_PROCESSING_SCRIPT,
        keys: [
          this.getKey({
            prefix: 'stale-parent-keys',
            workspaceId,
            objectMetadataId,
          }),
          drainingParentKeysKey,
        ],
        args: [String(size)],
      });
    }

    const parentRecordIdsByJoinColumnName: Record<string, string[]> = {};

    for (const parentKey of parentKeys) {
      const separatorIndex = parentKey.indexOf(PARENT_KEY_SEPARATOR);

      (parentRecordIdsByJoinColumnName[parentKey.slice(0, separatorIndex)] ??=
        []).push(parentKey.slice(separatorIndex + 1));
    }

    return { parentRecordIdsByJoinColumnName, afterRecordId };
  }

  // Null once every record of the draining parents is resolved
  async advanceDrainingParentRecords({
    workspaceId,
    objectMetadataId,
    afterRecordId,
  }: RecomputeDirtyStoredFormulaRecordsJobData & {
    afterRecordId: string | null;
  }): Promise<boolean> {
    const drainingCursorKey = this.getKey({
      prefix: 'draining-parent-cursor',
      workspaceId,
      objectMetadataId,
    });

    if (isDefined(afterRecordId)) {
      await this.cacheStorageService.set(drainingCursorKey, afterRecordId);

      return true;
    }

    await this.cacheStorageService.del(
      this.getKey({
        prefix: 'draining-parent-keys',
        workspaceId,
        objectMetadataId,
      }),
    );
    await this.cacheStorageService.del(drainingCursorKey);

    return (
      (await this.cacheStorageService.getSetLength(
        this.getKey({
          prefix: 'stale-parent-keys',
          workspaceId,
          objectMetadataId,
        }),
      )) > 0
    );
  }

  async addDirtyRecordIds({
    workspaceId,
    objectMetadataId,
    recordIds,
  }: RecomputeDirtyStoredFormulaRecordsJobData & {
    recordIds: string[];
  }): Promise<void> {
    await this.cacheStorageService.setAdd(
      this.getKey({
        prefix: 'dirty-record-ids',
        workspaceId,
        objectMetadataId,
      }),
      recordIds,
    );
  }

  async markProcessingRecordsDirty({
    workspaceId,
    objectMetadataId,
  }: RecomputeDirtyStoredFormulaRecordsJobData): Promise<void> {
    const processingRecordIds = await this.cacheStorageService.setMembers(
      this.getKey({
        prefix: 'processing-record-ids',
        workspaceId,
        objectMetadataId,
      }),
    );

    await this.markRecordsDirty({
      workspaceId,
      objectMetadataId,
      recordIds: processingRecordIds,
    });
  }

  async popDirtyRecordIds({
    workspaceId,
    objectMetadataId,
    size,
  }: RecomputeDirtyStoredFormulaRecordsJobData & { size: number }): Promise<
    string[]
  > {
    const dirtyRecordIdsKey = this.getKey({
      prefix: 'dirty-record-ids',
      workspaceId,
      objectMetadataId,
    });
    const processingRecordIdsKey = this.getKey({
      prefix: 'processing-record-ids',
      workspaceId,
      objectMetadataId,
    });

    // Ids left by a run that died before completing go back in the queue
    const unfinishedRecordIds = await this.cacheStorageService.setMembers(
      processingRecordIdsKey,
    );

    if (isNonEmptyArray(unfinishedRecordIds)) {
      await this.cacheStorageService.setAdd(
        dirtyRecordIdsKey,
        unfinishedRecordIds,
      );
      await this.cacheStorageService.del(processingRecordIdsKey);
    }

    const recordIds = await this.cacheStorageService.runScript<string[]>({
      script: POP_DIRTY_RECORDS_INTO_PROCESSING_SCRIPT,
      keys: [dirtyRecordIdsKey, processingRecordIdsKey],
      args: [String(size)],
    });

    return recordIds;
  }

  async completeDirtyRecordIds({
    workspaceId,
    objectMetadataId,
    recordIds,
  }: RecomputeDirtyStoredFormulaRecordsJobData & {
    recordIds: string[];
  }): Promise<void> {
    await this.cacheStorageService.setRemove(
      this.getKey({
        prefix: 'processing-record-ids',
        workspaceId,
        objectMetadataId,
      }),
      recordIds,
    );
  }

  // Keeps a stalled job's rerun from taking back the ids its still-running first worker holds
  async acquireRecomputeRun({
    workspaceId,
    objectMetadataId,
  }: RecomputeDirtyStoredFormulaRecordsJobData): Promise<string | undefined> {
    const runToken = await this.cacheStorageService.acquireLock({
      key: this.getKey({
        prefix: 'recompute-running',
        workspaceId,
        objectMetadataId,
      }),
      ttl: STORED_FORMULA_FIELD_RECOMPUTE_RUN_TTL_MS,
    });

    return isDefined(runToken) ? runToken : undefined;
  }

  async releaseRecomputeRun({
    workspaceId,
    objectMetadataId,
    runToken,
  }: Pick<
    RecomputeDirtyStoredFormulaRecordsJobData,
    'workspaceId' | 'objectMetadataId'
  > & {
    runToken: string;
  }): Promise<void> {
    await this.cacheStorageService.releaseLock({
      key: this.getKey({
        prefix: 'recompute-running',
        workspaceId,
        objectMetadataId,
      }),
      ownerToken: runToken,
    });
  }

  // The debounce gathers the writes of a burst; a run continuing a drain has nothing to wait for
  async scheduleRecompute({
    workspaceId,
    objectMetadataId,
    shouldRunAtOnce = false,
  }: RecomputeDirtyStoredFormulaRecordsJobData & {
    shouldRunAtOnce?: boolean;
  }): Promise<void> {
    await this.messageQueueService.add<RecomputeDirtyStoredFormulaRecordsJobData>(
      RECOMPUTE_DIRTY_STORED_FORMULA_RECORDS_JOB_NAME,
      { workspaceId, objectMetadataId },
      {
        delay: shouldRunAtOnce ? 0 : STORED_FORMULA_FIELD_RECOMPUTE_DEBOUNCE_MS,
        deduplication: {
          id: `stored-formula-field-recompute:${workspaceId}:${objectMetadataId}`,
          keepLastIfActive: true,
        },
        workspaceId,
        isWorkspaceJob: true,
      },
    );
  }

  private getKey({
    prefix,
    workspaceId,
    objectMetadataId,
  }: RecomputeDirtyStoredFormulaRecordsJobData & {
    prefix:
      | 'dirty-record-ids'
      | 'processing-record-ids'
      | 'recompute-running'
      | 'stale-parent-keys'
      | 'draining-parent-keys'
      | 'draining-parent-cursor';
  }): string {
    return `${prefix}:${workspaceId}:${objectMetadataId}`;
  }
}
