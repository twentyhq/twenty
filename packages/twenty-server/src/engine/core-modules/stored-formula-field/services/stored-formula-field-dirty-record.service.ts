import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { POP_DIRTY_RECORDS_INTO_PROCESSING_SCRIPT } from 'src/engine/core-modules/stored-formula-field/constants/pop-dirty-records-into-processing-script.constant';
import { RECOMPUTE_DIRTY_STORED_FORMULA_RECORDS_JOB_NAME } from 'src/engine/core-modules/stored-formula-field/constants/recompute-dirty-stored-formula-records-job-name.constant';
import { STORED_FORMULA_FIELD_DIRTY_MARK_VERSION_TTL_MS } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-dirty-mark-version-ttl-ms.constant';
import { STORED_FORMULA_FIELD_RECOMPUTE_RUN_TTL_MS } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-recompute-run-ttl-ms.constant';
import { STORED_FORMULA_FIELD_RECOMPUTE_DEBOUNCE_MS } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-recompute-debounce-ms.constant';
import { type RecomputeDirtyStoredFormulaRecordsJobData } from 'src/engine/core-modules/stored-formula-field/types/recompute-dirty-stored-formula-records-job-data.type';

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

    await this.cacheStorageService.set(
      this.getKey({
        prefix: 'dirty-mark-version',
        workspaceId,
        objectMetadataId,
      }),
      v4(),
      STORED_FORMULA_FIELD_DIRTY_MARK_VERSION_TTL_MS,
    );
    await this.cacheStorageService.setAdd(
      this.getKey({
        prefix: 'dirty-record-ids',
        workspaceId,
        objectMetadataId,
      }),
      recordIds,
    );

    await this.scheduleRecompute({ workspaceId, objectMetadataId });
  }

  // A version recreated after a flush or expiry never equals one read before, so it reads as a change
  async getDirtyMarkVersion({
    workspaceId,
    objectMetadataId,
  }: RecomputeDirtyStoredFormulaRecordsJobData): Promise<string> {
    const dirtyMarkVersionKey = this.getKey({
      prefix: 'dirty-mark-version',
      workspaceId,
      objectMetadataId,
    });
    const dirtyMarkVersion =
      await this.cacheStorageService.get<string>(dirtyMarkVersionKey);

    if (isDefined(dirtyMarkVersion)) {
      return dirtyMarkVersion;
    }

    const createdDirtyMarkVersion = v4();

    await this.cacheStorageService.set(
      dirtyMarkVersionKey,
      createdDirtyMarkVersion,
      STORED_FORMULA_FIELD_DIRTY_MARK_VERSION_TTL_MS,
    );

    return createdDirtyMarkVersion;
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
  }: RecomputeDirtyStoredFormulaRecordsJobData): Promise<boolean> {
    return this.cacheStorageService.setIfAbsent(
      this.getKey({
        prefix: 'recompute-running',
        workspaceId,
        objectMetadataId,
      }),
      true,
      STORED_FORMULA_FIELD_RECOMPUTE_RUN_TTL_MS,
    );
  }

  async releaseRecomputeRun({
    workspaceId,
    objectMetadataId,
  }: RecomputeDirtyStoredFormulaRecordsJobData): Promise<void> {
    await this.cacheStorageService.del(
      this.getKey({
        prefix: 'recompute-running',
        workspaceId,
        objectMetadataId,
      }),
    );
  }

  async scheduleRecompute({
    workspaceId,
    objectMetadataId,
  }: RecomputeDirtyStoredFormulaRecordsJobData): Promise<void> {
    await this.messageQueueService.add<RecomputeDirtyStoredFormulaRecordsJobData>(
      RECOMPUTE_DIRTY_STORED_FORMULA_RECORDS_JOB_NAME,
      { workspaceId, objectMetadataId },
      {
        delay: STORED_FORMULA_FIELD_RECOMPUTE_DEBOUNCE_MS,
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
      | 'dirty-mark-version'
      | 'processing-record-ids'
      | 'recompute-running';
  }): string {
    return `${prefix}:${workspaceId}:${objectMetadataId}`;
  }
}
