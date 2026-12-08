import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  ALL_METADATA_NAME,
  type AllMetadataName,
} from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import {
  type AllFlatEntityOperationRecordByMetadataName,
  type FlatEntityOperationRecord,
} from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { PRIVATABLE_ENTITY_NOT_FOUND_CODE } from 'src/engine/permissions/metadata-permissions/constants/privatable-entity-not-found-code.constant';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

type ReferencingEntity = {
  universalIdentifier: string;
  [key: string]: unknown;
};

type PrivatableEntityReference = {
  metadataName: PrivatableMetadataName;
  universalIdentifier: string;
};

const OPERATION_RECORD_KEY_BY_ACTION_TYPE = {
  create: 'flatEntityToCreate',
  update: 'flatEntityToUpdate',
  delete: 'flatEntityToDelete',
} as const satisfies Record<
  WorkspaceMigrationActionType,
  keyof FlatEntityOperationRecord<AllMetadataName>
>;

const isUnshareablePrivatableMetadataName = (
  metadataName: AllMetadataName,
): metadataName is PrivatableMetadataName =>
  isPrivatableMetadataName(metadataName) &&
  !Object.values<string>(ShareableMetadataName).includes(metadataName);

const getPrivatableEntityReferences = ({
  metadataName,
  entity,
}: {
  metadataName: AllMetadataName;
  entity: ReferencingEntity;
}): PrivatableEntityReference[] => {
  const parentReferences = Object.values<{
    metadataName: AllMetadataName;
    universalForeignKey: string;
  } | null>(ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName]).flatMap(
    (relation) => {
      if (
        !isDefined(relation) ||
        !isUnshareablePrivatableMetadataName(relation.metadataName)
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

  return isUnshareablePrivatableMetadataName(metadataName)
    ? [
        { metadataName, universalIdentifier: entity.universalIdentifier },
        ...parentReferences,
      ]
    : parentReferences;
};

export const validatePrivatableEntitiesVisibleToCaller = ({
  allFlatEntityOperationRecordByMetadataName,
  allFlatEntityMaps,
  authContext,
}: {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  allFlatEntityMaps: Partial<AllFlatEntityMaps>;
  authContext: WorkspaceAuthContext | undefined;
}): FailedFlatEntityValidation<
  AllMetadataName,
  WorkspaceMigrationActionType
>[] => {
  if (!isDefined(authContext) || isSystemAuthContext(authContext)) {
    return [];
  }

  const isReferenceVisibleToCaller = ({
    metadataName,
    universalIdentifier,
  }: PrivatableEntityReference) => {
    const privatableEntity =
      allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)]
        ?.byUniversalIdentifier[universalIdentifier];

    return (
      !isDefined(privatableEntity) ||
      isPrivatableEntityVisibleToCaller({ privatableEntity, authContext })
    );
  };

  return Object.values(ALL_METADATA_NAME).flatMap((metadataName) => {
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

        const areReferencesVisibleToCaller = [requestedEntity, existingEntity]
          .filter(isDefined)
          .flatMap((entity) =>
            getPrivatableEntityReferences({ metadataName, entity }),
          )
          .every(isReferenceVisibleToCaller);

        if (areReferencesVisibleToCaller) {
          return [];
        }

        return [
          {
            type,
            metadataName,
            errors: [
              {
                code: PRIVATABLE_ENTITY_NOT_FOUND_CODE,
                message: `${metadataName} ${requestedEntity.universalIdentifier} not found`,
                userFriendlyMessage: msg`Not found`,
              },
            ],
            flatEntityMinimalInformation: {
              universalIdentifier: requestedEntity.universalIdentifier,
            },
          },
        ];
      }),
    );
  });
};
