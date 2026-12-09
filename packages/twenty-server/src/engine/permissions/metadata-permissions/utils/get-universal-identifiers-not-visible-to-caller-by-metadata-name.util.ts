import { isNonEmptyString } from '@sniptt/guards';
import {
  ALL_METADATA_NAME,
  type AllMetadataName,
} from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { type FlatEntityOperationRecord } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { type WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';

type ReferencingEntity = {
  universalIdentifier: string;
  [key: string]: unknown;
};

type ReferencingEntityByUniversalIdentifier = Partial<
  Record<string, ReferencingEntity>
>;

type ReferencingEntityOperationRecordByMetadataName = Partial<
  Record<
    AllMetadataName,
    Record<
      keyof FlatEntityOperationRecord<AllMetadataName>,
      ReferencingEntityByUniversalIdentifier
    >
  >
>;

type ReferencingEntityMapsByMapsKey = {
  [
    TMetadataName in AllMetadataName as MetadataToFlatEntityMapsKey<TMetadataName>
  ]?: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        TMetadataName extends PrivatableMetadataName
          ? ReferencingEntity & PrivatableEntity
          : ReferencingEntity
      >
    >;
  };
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

const SHAREABLE_METADATA_NAMES: ReadonlySet<string> = new Set(
  Object.values(ShareableMetadataName),
);

const isUnshareablePrivatableMetadataName = (
  metadataName: AllMetadataName,
): metadataName is PrivatableMetadataName =>
  isPrivatableMetadataName(metadataName) &&
  !SHAREABLE_METADATA_NAMES.has(metadataName);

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

export const getUniversalIdentifiersNotVisibleToCallerByMetadataName = ({
  allFlatEntityOperationRecordByMetadataName,
  allFlatEntityMaps,
  authContext,
}: {
  allFlatEntityOperationRecordByMetadataName: ReferencingEntityOperationRecordByMetadataName;
  allFlatEntityMaps: ReferencingEntityMapsByMapsKey;
  authContext: WorkspaceAuthContext | undefined;
}): Partial<Record<AllMetadataName, ReadonlySet<string>>> => {
  if (!isDefined(authContext) || isSystemAuthContext(authContext)) {
    return {};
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

  return Object.fromEntries(
    Object.values(ALL_METADATA_NAME).flatMap((metadataName) => {
      const operationRecord =
        allFlatEntityOperationRecordByMetadataName[metadataName];

      if (!isDefined(operationRecord)) {
        return [];
      }

      const universalIdentifiersNotVisibleToCaller = Object.values(
        WORKSPACE_MIGRATION_ACTION_TYPE,
      ).flatMap((type) =>
        Object.values(
          operationRecord[OPERATION_RECORD_KEY_BY_ACTION_TYPE[type]],
        )
          .filter(isDefined)
          .filter((requestedEntity) => {
            const existingEntity =
              type === WORKSPACE_MIGRATION_ACTION_TYPE.create
                ? undefined
                : allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)]
                    ?.byUniversalIdentifier[
                    requestedEntity.universalIdentifier
                  ];

            return ![requestedEntity, existingEntity]
              .filter(isDefined)
              .flatMap((entity) =>
                getPrivatableEntityReferences({ metadataName, entity }),
              )
              .every(isReferenceVisibleToCaller);
          })
          .map(({ universalIdentifier }) => universalIdentifier),
      );

      return universalIdentifiersNotVisibleToCaller.length > 0
        ? [[metadataName, new Set(universalIdentifiersNotVisibleToCaller)]]
        : [];
    }),
  );
};
