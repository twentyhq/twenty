import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { METADATA_EVENTS_TO_EMIT } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/metadata-event-to-emit.constant';
import {
  type CreateMetadataEvent,
  type MetadataEvent,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';
import { flatEntityToScalarFlatEntity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/flat-entity-to-scalar-flat-entity.util';

export const deriveMetadataEventsFromCreateAction = (
  flatAction: AllFlatWorkspaceMigrationAction<'create'>,
): MetadataEvent[] => {
  const events = deriveAllMetadataEventsFromCreateAction(flatAction);

  return events.filter((event) => METADATA_EVENTS_TO_EMIT[event.metadataName]);
};

const deriveAllMetadataEventsFromCreateAction = (
  flatAction: AllFlatWorkspaceMigrationAction<'create'>,
): MetadataEvent[] => {
  switch (flatAction.metadataName) {
    case 'objectMetadata': {
      const objectEvent: CreateMetadataEvent<'objectMetadata'> = {
        type: 'created',
        metadataName: 'objectMetadata',
        recordId: flatAction.flatEntities[0].id,
        properties: {
          after: flatEntityToScalarFlatEntity({
            flatEntity: flatAction.flatEntities[0],
            metadataName: 'objectMetadata',
          }),
        },
      };

      const fieldEvents: MetadataEvent[] = flatAction.flatFieldMetadatas.map(
        (flatFieldMetadata): CreateMetadataEvent<'fieldMetadata'> => ({
          type: 'created',
          recordId: flatFieldMetadata.id,
          metadataName: 'fieldMetadata',
          properties: {
            after: flatEntityToScalarFlatEntity({
              flatEntity: flatFieldMetadata,
              metadataName: 'fieldMetadata',
            }),
          },
        }),
      );

      return [objectEvent, ...fieldEvents];
    }
    default: {
      return flatAction.flatEntities.map((flatEntity) => ({
        type: 'created',
        recordId: flatEntity.id,
        metadataName: flatAction.metadataName,
        properties: {
          after: flatEntityToScalarFlatEntity({
            flatEntity,
            metadataName: flatAction.metadataName,
          }),
        },
      }));
    }
  }
};
