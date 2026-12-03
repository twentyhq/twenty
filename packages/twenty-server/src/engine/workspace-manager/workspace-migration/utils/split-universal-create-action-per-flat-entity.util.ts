import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const splitUniversalCreateActionPerFlatEntity = <
  TAction extends AllUniversalWorkspaceMigrationAction<'create'>,
>(
  action: TAction,
): {
  universalFlatEntity: TAction['flatEntities'][number];
  singleEntityAction: TAction;
}[] => {
  const { idByUniversalIdentifier, ...actionWithoutIds } = action;

  return action.flatEntities.map((universalFlatEntity) => {
    const id =
      idByUniversalIdentifier?.[universalFlatEntity.universalIdentifier];

    return {
      universalFlatEntity,
      singleEntityAction: {
        ...actionWithoutIds,
        flatEntities: [universalFlatEntity],
        ...(isDefined(id) && {
          idByUniversalIdentifier: {
            [universalFlatEntity.universalIdentifier]: id,
          },
        }),
      } as TAction,
    };
  });
};
