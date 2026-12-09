import { isNonEmptyString } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';
import { type UniversalIdentifiersSharedWithCallerByMetadataName } from 'src/engine/permissions/metadata-share/types/universal-identifiers-shared-with-caller-by-metadata-name.type';
import { isShareableMetadataName } from 'src/engine/permissions/metadata-share/utils/is-shareable-metadata-name.util';

type UniversalFlatEntity = {
  universalIdentifier: string;
  [key: string]: unknown;
};

type UniversalFlatEntityMapsByMapsKey = {
  [
    TMetadataName in AllMetadataName as MetadataToFlatEntityMapsKey<TMetadataName>
  ]?: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        TMetadataName extends PrivatableMetadataName
          ? UniversalFlatEntity & PrivatableEntity
          : UniversalFlatEntity
      >
    >;
  };
};

type PrivatableEntityReference = {
  metadataName: PrivatableMetadataName;
  universalIdentifier: string;
};

const getPrivatableEntityReferences = ({
  metadataName,
  universalFlatEntity,
}: {
  metadataName: AllMetadataName;
  universalFlatEntity: UniversalFlatEntity;
}): PrivatableEntityReference[] => {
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

      const parentUniversalIdentifier =
        universalFlatEntity[relation.universalForeignKey];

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
        {
          metadataName,
          universalIdentifier: universalFlatEntity.universalIdentifier,
        },
        ...parentReferences,
      ]
    : parentReferences;
};

const isPrivatableEntitySharedWithCaller = ({
  reference,
  universalIdentifiersSharedWithCallerByMetadataName,
}: {
  reference: PrivatableEntityReference;
  universalIdentifiersSharedWithCallerByMetadataName: UniversalIdentifiersSharedWithCallerByMetadataName;
}): boolean =>
  isShareableMetadataName(reference.metadataName) &&
  (universalIdentifiersSharedWithCallerByMetadataName[
    reference.metadataName
  ]?.has(reference.universalIdentifier) ??
    false);

export const isUniversalFlatEntityVisibleToCaller = ({
  metadataName,
  universalFlatEntity,
  allUniversalFlatEntityMaps,
  authContext,
  universalIdentifiersSharedWithCallerByMetadataName = {},
}: {
  metadataName: AllMetadataName;
  universalFlatEntity: UniversalFlatEntity;
  allUniversalFlatEntityMaps: UniversalFlatEntityMapsByMapsKey;
  authContext: WorkspaceAuthContext | undefined;
  universalIdentifiersSharedWithCallerByMetadataName?: UniversalIdentifiersSharedWithCallerByMetadataName;
}): boolean => {
  if (!isDefined(authContext) || isSystemAuthContext(authContext)) {
    return true;
  }

  return getPrivatableEntityReferences({
    metadataName,
    universalFlatEntity,
  }).every((reference) => {
    const privatableEntity =
      allUniversalFlatEntityMaps[
        getMetadataFlatEntityMapsKey(reference.metadataName)
      ]?.byUniversalIdentifier[reference.universalIdentifier];

    return (
      !isDefined(privatableEntity) ||
      isPrivatableEntityVisibleToCaller({ privatableEntity, authContext }) ||
      isPrivatableEntitySharedWithCaller({
        reference,
        universalIdentifiersSharedWithCallerByMetadataName,
      })
    );
  });
};
