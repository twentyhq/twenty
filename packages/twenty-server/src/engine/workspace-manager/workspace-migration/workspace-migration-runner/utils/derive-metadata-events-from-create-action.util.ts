import { assertUnreachable } from 'twenty-shared/utils';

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
      return flatAction.flatEntities.flatMap((flatObjectMetadata) => [
        {
          type: 'created',
          metadataName: 'objectMetadata',
          recordId: flatObjectMetadata.id,
          properties: {
            after: flatEntityToScalarFlatEntity({
              flatEntity: flatObjectMetadata,
              metadataName: 'objectMetadata',
            }),
          },
        } satisfies CreateMetadataEvent<'objectMetadata'>,
        ...flatAction.flatFieldMetadatas
          .filter(
            (flatFieldMetadata) =>
              flatFieldMetadata.objectMetadataId === flatObjectMetadata.id,
          )
          .map((flatFieldMetadata): CreateMetadataEvent<'fieldMetadata'> => ({
            type: 'created',
            recordId: flatFieldMetadata.id,
            metadataName: 'fieldMetadata',
            properties: {
              after: flatEntityToScalarFlatEntity({
                flatEntity: flatFieldMetadata,
                metadataName: 'fieldMetadata',
              }),
            },
          })),
      ]);
    }
    case 'applicationVariable': {
      return [];
    }
    case 'fieldMetadata':
    case 'view':
    case 'viewField':
    case 'viewGroup':
    case 'viewFieldGroup':
    case 'rowLevelPermissionPredicate':
    case 'rowLevelPermissionPredicateGroup':
    case 'rowLevelPermissionRule':
    case 'viewFilterGroup':
    case 'index':
    case 'logicFunction':
    case 'viewFilter':
    case 'role':
    case 'roleTarget':
    case 'agent':
    case 'skill':
    case 'pageLayout':
    case 'pageLayoutWidget':
    case 'pageLayoutTab':
    case 'pageLayoutFilter':
    case 'pageLayoutFilterBinding':
    case 'commandMenuItem':
    case 'frontComponent':
    case 'navigationMenuItem':
    case 'rolePermissionFlag':
    case 'permissionFlag':
    case 'objectPermission':
    case 'fieldPermission':
    case 'viewSort':
    case 'webhook':
    case 'mcpServer':
    case 'workflow':
    case 'workflowVersion':
    case 'connectionProvider':
    case 'messagingProvider':
    case 'eventMetadata':
    case 'timelineActivityType':
    case 'agentChatChannel':
    case 'agentChatChannelRole':
    case 'settingsMenuItem':
    case 'fieldMetadataOption':
    case 'relatedRecordPath':
    case 'validationRule':
    case 'searchFieldMetadata': {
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
    default: {
      assertUnreachable(flatAction);
    }
  }
};
