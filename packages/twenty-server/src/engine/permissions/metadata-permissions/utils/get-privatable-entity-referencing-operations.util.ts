import { isNonEmptyString } from '@sniptt/guards';
import {
  ALL_METADATA_NAME,
  type AllMetadataName,
} from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import {
  type AllFlatEntityOperationRecordByMetadataName,
  type FlatEntityOperationRecord,
} from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';
import { WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';

type ReferencingEntity = {
  universalIdentifier: string;
  [key: string]: unknown;
};

export type PrivatableEntityReference = {
  metadataName: PrivatableMetadataName;
  privatableEntity: PrivatableEntity & { id: string };
};

export type PrivatableEntityReferencingOperation = {
  type: WorkspaceMigrationActionType;
  metadataName: AllMetadataName;
  universalIdentifier: string;
  privatableEntityReferences: PrivatableEntityReference[];
};

const OPERATION_RECORD_KEY_BY_ACTION_TYPE = {
  create: 'flatEntityToCreate',
  update: 'flatEntityToUpdate',
  delete: 'flatEntityToDelete',
} as const satisfies Record<
  WorkspaceMigrationActionType,
  keyof FlatEntityOperationRecord<AllMetadataName>
>;

const getReferencedPrivatableUniversalIdentifiers = ({
  metadataName,
  entity,
}: {
  metadataName: AllMetadataName;
  entity: ReferencingEntity;
}): { metadataName: PrivatableMetadataName; universalIdentifier: string }[] => {
  const parentReferences = Object.values<{
    metadataName: AllMetadataName;
    universalForeignKey: string;
  } | null>(ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName]).flatMap(
    (relation) => {
      if (
        !isDefined(relation) ||
        !isPrivatableMetadataName(relation.metadataName)
      ) {
        return [];
      }

      const parentUniversalIdentifier = entity[relation.universalForeignKey];

      return isNonEmptyString(parentUniversalIdentifier)
        ? [
            {
              metadataName: relation.metadataName,
              universalIdentifier: parentUniversalIdentifier,
            },
          ]
        : [];
    },
  );

  return isPrivatableMetadataName(metadataName)
    ? [
        { metadataName, universalIdentifier: entity.universalIdentifier },
        ...parentReferences,
      ]
    : parentReferences;
};

export const getPrivatableEntityReferencingOperations = ({
  allFlatEntityOperationRecordByMetadataName,
  allFlatEntityMaps,
}: {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  allFlatEntityMaps: Partial<AllFlatEntityMaps>;
}): PrivatableEntityReferencingOperation[] =>
  Object.values(ALL_METADATA_NAME).flatMap((metadataName) => {
    const operationRecord:
      | FlatEntityOperationRecord<AllMetadataName>
      | undefined = allFlatEntityOperationRecordByMetadataName[metadataName];

    if (!isDefined(operationRecord)) {
      return [];
    }

    return Object.values(WORKSPACE_MIGRATION_ACTION_TYPE).flatMap((type) =>
      Object.values(
        operationRecord[OPERATION_RECORD_KEY_BY_ACTION_TYPE[type]],
      ).flatMap((requestedEntity) => {
        if (!isDefined(requestedEntity)) {
          return [];
        }

        const existingEntity =
          type === WORKSPACE_MIGRATION_ACTION_TYPE.create
            ? undefined
            : allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)]
                ?.byUniversalIdentifier[requestedEntity.universalIdentifier];

        const privatableEntityReferences = [requestedEntity, existingEntity]
          .filter(isDefined)
          .flatMap((entity) =>
            getReferencedPrivatableUniversalIdentifiers({
              metadataName,
              entity,
            }),
          )
          .flatMap((reference) => {
            const privatableEntity =
              allFlatEntityMaps[
                getMetadataFlatEntityMapsKey(reference.metadataName)
              ]?.byUniversalIdentifier[reference.universalIdentifier];

            return isDefined(privatableEntity)
              ? [{ metadataName: reference.metadataName, privatableEntity }]
              : [];
          });

        return privatableEntityReferences.length > 0
          ? [
              {
                type,
                metadataName,
                universalIdentifier: requestedEntity.universalIdentifier,
                privatableEntityReferences,
              },
            ]
          : [];
      }),
    );
  });
