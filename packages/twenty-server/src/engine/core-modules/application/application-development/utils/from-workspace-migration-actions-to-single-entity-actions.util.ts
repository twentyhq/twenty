import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

// TODO(@charlesBochet): drop once twenty-cli reads flatEntities from SyncAction
export const fromWorkspaceMigrationActionsToSingleEntityActions = (
  actions: AllUniversalWorkspaceMigrationAction[],
) =>
  actions
    .map((action) => {
      if (action.type !== 'create') {
        return [action];
      }

      const {
        flatEntities,
        createdEntityIdByUniversalIdentifier,
        ...actionWithoutFlatEntities
      } = action;

      if (action.metadataName === 'fieldMetadata') {
        const [flatEntity, relatedUniversalFlatFieldMetadata] = flatEntities;

        return [
          {
            ...actionWithoutFlatEntities,
            flatEntity,
            id: createdEntityIdByUniversalIdentifier?.[
              flatEntity.universalIdentifier
            ],
            ...(isDefined(relatedUniversalFlatFieldMetadata) && {
              relatedUniversalFlatFieldMetadata,
              relatedFieldId:
                createdEntityIdByUniversalIdentifier?.[
                  relatedUniversalFlatFieldMetadata.universalIdentifier
                ],
            }),
          },
        ];
      }

      return flatEntities.map((flatEntity) => ({
        ...actionWithoutFlatEntities,
        flatEntity,
        id: createdEntityIdByUniversalIdentifier?.[
          flatEntity.universalIdentifier
        ],
      }));
    })
    .flat();
