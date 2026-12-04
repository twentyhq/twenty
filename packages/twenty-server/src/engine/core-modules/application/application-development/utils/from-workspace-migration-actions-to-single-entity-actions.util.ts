import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

// TODO(@charlesBochet): drop once twenty-cli reads flatEntities from SyncAction
export const fromWorkspaceMigrationActionsToSingleEntityActions = (
  actions: AllUniversalWorkspaceMigrationAction[],
) =>
  actions.map((action) => {
    if (action.type !== 'create') {
      return action;
    }

    if (action.metadataName !== 'fieldMetadata') {
      const { flatEntities, ...actionWithoutFlatEntities } = action;

      return { ...actionWithoutFlatEntities, flatEntity: flatEntities[0] };
    }

    const { flatEntities, ...actionWithoutFlatEntities } = action;
    const [flatEntity, relatedUniversalFlatFieldMetadata] = flatEntities;

    return {
      ...actionWithoutFlatEntities,
      flatEntity,
      ...(isDefined(relatedUniversalFlatFieldMetadata) && {
        relatedUniversalFlatFieldMetadata,
        relatedFieldId:
          action.fieldIdByUniversalIdentifier?.[
            relatedUniversalFlatFieldMetadata.universalIdentifier
          ],
      }),
    };
  });
