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
import {
  isMetadataUniversalIdentifierSharedWithCaller,
  type MetadataShareCacheDataMaps,
} from 'src/engine/permissions/metadata-share/utils/is-metadata-universal-identifier-shared-with-caller.util';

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

export const isUniversalFlatEntityVisibleToCaller = ({
  metadataName,
  universalFlatEntity,
  allUniversalFlatEntityMaps,
  authContext,
  metadataShareCacheDataMaps,
}: {
  metadataName: AllMetadataName;
  universalFlatEntity: UniversalFlatEntity;
  allUniversalFlatEntityMaps: UniversalFlatEntityMapsByMapsKey;
  authContext: WorkspaceAuthContext | undefined;
  metadataShareCacheDataMaps: MetadataShareCacheDataMaps;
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

    if (
      !isDefined(privatableEntity) ||
      isPrivatableEntityVisibleToCaller({ privatableEntity, authContext })
    ) {
      return true;
    }

    const isSharedWithCaller = isMetadataUniversalIdentifierSharedWithCaller({
      metadataName: reference.metadataName,
      metadataUniversalIdentifier: reference.universalIdentifier,
      authContext,
      metadataShareCacheDataMaps,
    });

    return isSharedWithCaller;
  });
};
