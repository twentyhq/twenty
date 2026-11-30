import { Injectable } from '@nestjs/common';

import { type ObjectRecordBaseEvent } from 'twenty-shared/database-events';

import {
  type StaleStoredFormulaRecordKind,
  StoredFormulaFieldStaleRecordService,
} from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-stale-record.service';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

type RecordEventBatch = Pick<
  WorkspaceEventBatch<ObjectRecordBaseEvent<Record<string, unknown>>>,
  'workspaceId' | 'objectMetadata' | 'events'
>;

@Injectable()
export class StoredFormulaFieldRecordEventListener {
  constructor(
    private readonly storedFormulaFieldStaleRecordService: StoredFormulaFieldStaleRecordService,
  ) {}

  // The write computed the record's own formulas: marking it only re-checks them against a concurrent write.
  // No record looks a new one up yet.
  @OnDatabaseBatchEvent('*', DatabaseEventAction.CREATED)
  async handleRecordsCreated(batch: RecordEventBatch): Promise<void> {
    await this.markStaleRecordsDirty({
      batch,
      isRecordUpdate: false,
      staleRecordKinds: ['own', 'related'],
    });
  }

  // A restored record's stored formulas went stale while it was deleted
  @OnDatabaseBatchEvent('*', DatabaseEventAction.RESTORED)
  async handleRecordsRestored(batch: RecordEventBatch): Promise<void> {
    await this.markStaleRecordsDirty({
      batch,
      isRecordUpdate: false,
      staleRecordKinds: ['own', 'related', 'lookingUp'],
    });
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.DELETED)
  @OnDatabaseBatchEvent('*', DatabaseEventAction.DESTROYED)
  async handleRecordsRemoved(batch: RecordEventBatch): Promise<void> {
    await this.markStaleRecordsDirty({
      batch,
      isRecordUpdate: false,
      staleRecordKinds: ['related', 'lookingUp'],
    });
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.UPDATED)
  async handleRecordsUpdated(batch: RecordEventBatch): Promise<void> {
    await this.markStaleRecordsDirty({
      batch,
      isRecordUpdate: true,
      staleRecordKinds: ['own', 'related', 'lookingUp'],
    });
  }

  private async markStaleRecordsDirty({
    batch: { workspaceId, objectMetadata, events },
    isRecordUpdate,
    staleRecordKinds,
  }: {
    batch: RecordEventBatch;
    isRecordUpdate: boolean;
    staleRecordKinds: StaleStoredFormulaRecordKind[];
  }): Promise<void> {
    await this.storedFormulaFieldStaleRecordService.markStaleRecordsDirty({
      workspaceId,
      objectMetadataId: objectMetadata.id,
      recordChanges: events,
      isRecordUpdate,
      staleRecordKinds,
    });
  }
}
