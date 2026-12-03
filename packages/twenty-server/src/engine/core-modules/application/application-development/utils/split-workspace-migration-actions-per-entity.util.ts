import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

type UniversalCreateAction = AllUniversalWorkspaceMigrationAction<'create'>;

type SingleEntityUniversalCreateAction = Omit<
  UniversalCreateAction,
  'flatEntities' | 'idByUniversalIdentifier'
> & {
  flatEntity: UniversalCreateAction['flatEntities'][number];
  id?: string;
};

export const splitWorkspaceMigrationActionsPerEntity = (
  actions: AllUniversalWorkspaceMigrationAction[],
): (
  | AllUniversalWorkspaceMigrationAction<'update' | 'delete'>
  | SingleEntityUniversalCreateAction
)[] =>
  actions.flatMap(
    (
      action,
    ): (
      | AllUniversalWorkspaceMigrationAction<'update' | 'delete'>
      | SingleEntityUniversalCreateAction
    )[] => {
      if (action.type !== 'create') {
        return [action];
      }

      const { flatEntities, idByUniversalIdentifier, ...createActionRest } =
        action;

      return flatEntities.map((flatEntity) => {
        const id = idByUniversalIdentifier?.[flatEntity.universalIdentifier];

        return {
          ...createActionRest,
          ...('universalFlatFieldMetadatas' in createActionRest && {
            universalFlatFieldMetadatas:
              createActionRest.universalFlatFieldMetadatas.filter(
                (universalFlatFieldMetadata) =>
                  universalFlatFieldMetadata.objectMetadataUniversalIdentifier ===
                  flatEntity.universalIdentifier,
              ),
          }),
          flatEntity,
          ...(isDefined(id) && { id }),
        };
      });
    },
  );
