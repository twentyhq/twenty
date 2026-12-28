import { Injectable } from '@nestjs/common';

import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';

type RecordSnapshotKey = 'before' | 'after';

// Upserts repeat a created or updated event, whose own workflow run carries the relations
const ENRICHED_RECORD_SNAPSHOT_KEYS_BY_ACTION: Partial<
  Record<`${DatabaseEventAction}`, RecordSnapshotKey[]>
> = {
  created: ['after'],
  restored: ['after'],
  updated: ['before', 'after'],
  deleted: ['before'],
  destroyed: ['before'],
};

@Injectable()
export class WorkflowRecordEventRelationEnricherWorkspaceService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
  ) {}

  // Workflow steps read the record's many-to-one relations as nested records
  async enrich(
    workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>,
  ): Promise<WorkspaceEventBatch<ObjectRecordEvent>> {
    const { action } = parseEventNameOrThrow(workspaceEventBatch.name);
    const recordSnapshotKeys = ENRICHED_RECORD_SNAPSHOT_KEYS_BY_ACTION[action];

    if (!isDefined(recordSnapshotKeys)) {
      return workspaceEventBatch;
    }

    const enrichedBatch = structuredClone(workspaceEventBatch);

    for (const recordSnapshotKey of recordSnapshotKeys) {
      await this.enrichRecordsWithRelations({
        workspaceId: enrichedBatch.workspaceId,
        objectNameSingular: enrichedBatch.objectMetadata.nameSingular,
        records: enrichedBatch.events
          .map(
            (event) =>
              (
                event.properties as Partial<
                  Record<RecordSnapshotKey, Partial<ObjectRecord>>
                >
              )[recordSnapshotKey],
          )
          .filter(isDefined),
      });
    }

    return enrichedBatch;
  }

  private async enrichRecordsWithRelations({
    workspaceId,
    objectNameSingular,
    records,
  }: {
    workspaceId: string;
    objectNameSingular: string;
    records: Partial<ObjectRecord>[];
  }): Promise<void> {
    const {
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workflowMetadataReadService.getObjectMetadataInfo(
      objectNameSingular,
      workspaceId,
    );

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const { fieldIdByJoinColumnName } = buildFieldMapsFromFlatObjectMetadata(
        flatFieldMetadataMaps,
        flatObjectMetadata,
      );

      for (const [joinColumnName, joinFieldId] of Object.entries(
        fieldIdByJoinColumnName,
      )) {
        const joinField = findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityMaps: flatFieldMetadataMaps,
          flatEntityId: joinFieldId,
        });

        const joinRecordIds = records
          .map((record) => record[joinColumnName])
          .filter(isDefined);

        if (joinRecordIds.length === 0) {
          continue;
        }

        const relatedObjectNameSingular = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: joinField.relationTargetObjectMetadataId ?? undefined,
          flatEntityMaps: flatObjectMetadataMaps,
        })?.nameSingular;

        if (!isDefined(relatedObjectNameSingular)) {
          continue;
        }

        const relatedRecords = await this.workspaceOrmManager
          .getRepositoryWithoutPermissionChecks(relatedObjectNameSingular)
          .find({ where: { id: In(joinRecordIds) } });

        for (const record of records) {
          record[joinField.name] = relatedRecords.find(
            (relatedRecord) => relatedRecord.id === record[joinColumnName],
          );
        }
      }
    }, buildSystemAuthContext(workspaceId));
  }
}
