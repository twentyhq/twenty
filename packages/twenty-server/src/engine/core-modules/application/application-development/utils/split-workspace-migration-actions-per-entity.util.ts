import { isDefined } from 'twenty-shared/utils';

import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

// TODO(@charlesBochet): drop this split once twenty-cli reads flatEntities from SyncAction
type UniversalCreateAction = AllUniversalWorkspaceMigrationAction<'create'>;

type SingleEntityUniversalCreateAction = Omit<
  UniversalCreateAction,
  'flatEntities' | 'idByUniversalIdentifier'
> & {
  flatEntity: UniversalCreateAction['flatEntities'][number];
  id?: string;
};

const pickIdsByUniversalIdentifier = ({
  idByUniversalIdentifier,
  universalIdentifiers,
}: {
  idByUniversalIdentifier: Record<string, string>;
  universalIdentifiers: (string | null | undefined)[];
}): Record<string, string> | undefined => {
  const pickedIdByUniversalIdentifier = Object.fromEntries(
    universalIdentifiers
      .filter(isDefined)
      .filter((universalIdentifier) =>
        isDefined(idByUniversalIdentifier[universalIdentifier]),
      )
      .map((universalIdentifier) => [
        universalIdentifier,
        idByUniversalIdentifier[universalIdentifier],
      ]),
  );

  return Object.keys(pickedIdByUniversalIdentifier).length > 0
    ? pickedIdByUniversalIdentifier
    : undefined;
};

const splitCreateActionPerEntity = (
  action: UniversalCreateAction,
): SingleEntityUniversalCreateAction[] => {
  const { flatEntities, idByUniversalIdentifier, ...createActionRest } = action;

  return flatEntities.map((flatEntity) => {
    const id = idByUniversalIdentifier?.[flatEntity.universalIdentifier];
    const singleEntityCreateAction = {
      ...createActionRest,
      flatEntity,
      ...(isDefined(id) && { id }),
    } as SingleEntityUniversalCreateAction;

    if (
      action.metadataName === 'objectMetadata' &&
      'universalFlatFieldMetadatas' in singleEntityCreateAction
    ) {
      const universalFlatFieldMetadatas =
        action.universalFlatFieldMetadatas.filter(
          (universalFlatFieldMetadata) =>
            universalFlatFieldMetadata.objectMetadataUniversalIdentifier ===
            flatEntity.universalIdentifier,
        );

      return {
        ...singleEntityCreateAction,
        universalFlatFieldMetadatas,
        fieldIdByUniversalIdentifier: pickIdsByUniversalIdentifier({
          idByUniversalIdentifier: action.fieldIdByUniversalIdentifier ?? {},
          universalIdentifiers: universalFlatFieldMetadatas.map(
            ({ universalIdentifier }) => universalIdentifier,
          ),
        }),
      };
    }

    if (action.metadataName === 'fieldMetadata') {
      const universalFlatFieldMetadata =
        flatEntity as UniversalCreateAction['flatEntities'][number] & {
          relationTargetFieldMetadataUniversalIdentifier?: string | null;
          universalSettings?: Record<string, unknown> | null;
        };
      const { fieldIdByUniversalIdentifier, ...fieldCreateActionRest } =
        singleEntityCreateAction as SingleEntityUniversalCreateAction & {
          fieldIdByUniversalIdentifier?: Record<string, string>;
        };
      const referencedFieldIdByUniversalIdentifier =
        pickIdsByUniversalIdentifier({
          idByUniversalIdentifier: fieldIdByUniversalIdentifier ?? {},
          universalIdentifiers: [
            universalFlatFieldMetadata.relationTargetFieldMetadataUniversalIdentifier,
            universalFlatFieldMetadata.universalSettings
              ?.junctionTargetFieldUniversalIdentifier as string | undefined,
          ],
        });

      return {
        ...fieldCreateActionRest,
        ...(isDefined(referencedFieldIdByUniversalIdentifier) && {
          fieldIdByUniversalIdentifier: referencedFieldIdByUniversalIdentifier,
        }),
      } as SingleEntityUniversalCreateAction;
    }

    return singleEntityCreateAction;
  });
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
    )[] =>
      action.type === 'create' ? splitCreateActionPerEntity(action) : [action],
  );
