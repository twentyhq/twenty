import { isNonEmptyString } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { READ_PERMISSION_FLAG_BY_PRIVATABLE_METADATA_NAME } from 'src/engine/permissions/metadata-permissions/constants/read-permission-flag-by-privatable-metadata-name.constant';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';
import { type MetadataShareCacheDataMaps } from 'src/engine/permissions/metadata-share/types/metadata-share-cache-data-maps.type';
import { findUniversalIdentifiersSharedWithCaller } from 'src/engine/permissions/metadata-share/utils/find-universal-identifiers-shared-with-caller.util';

type UniversalFlatEntity = {
  universalIdentifier: string;
  applicationUniversalIdentifier?: string;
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

const INDIRECT_PAGE_LAYOUT_PARENTS: Partial<
  Record<
    AllMetadataName,
    {
      metadataName: 'pageLayoutTab' | 'pageLayoutFilter';
      universalForeignKey: string;
    }
  >
> = {
  pageLayoutWidget: {
    metadataName: 'pageLayoutTab',
    universalForeignKey: 'pageLayoutTabUniversalIdentifier',
  },
  pageLayoutFilterBinding: {
    metadataName: 'pageLayoutFilter',
    universalForeignKey: 'pageLayoutFilterUniversalIdentifier',
  },
};

const getPrivatableEntityReferences = ({
  metadataName,
  universalFlatEntity,
  allUniversalFlatEntityMaps,
}: {
  metadataName: AllMetadataName;
  universalFlatEntity: UniversalFlatEntity;
  allUniversalFlatEntityMaps: UniversalFlatEntityMapsByMapsKey;
}): PrivatableEntityReference[] => {
  const indirectParent = INDIRECT_PAGE_LAYOUT_PARENTS[metadataName];

  if (isDefined(indirectParent)) {
    const parentUniversalIdentifier =
      resolveEffectiveUniversalFlatEntityProperty({
        metadataName,
        universalFlatEntity,
        property: indirectParent.universalForeignKey,
      });
    const parent = isNonEmptyString(parentUniversalIdentifier)
      ? allUniversalFlatEntityMaps[
          getMetadataFlatEntityMapsKey(indirectParent.metadataName)
        ]?.byUniversalIdentifier[parentUniversalIdentifier]
      : undefined;

    return isDefined(parent)
      ? getPrivatableEntityReferences({
          metadataName: indirectParent.metadataName,
          universalFlatEntity: parent,
          allUniversalFlatEntityMaps,
        })
      : [];
  }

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
    allUniversalFlatEntityMaps,
  }).every((reference) => {
    const privatableEntity =
      allUniversalFlatEntityMaps[
        getMetadataFlatEntityMapsKey(reference.metadataName)
      ]?.byUniversalIdentifier[reference.universalIdentifier];

    const readPermissionFlag =
      READ_PERMISSION_FLAG_BY_PRIVATABLE_METADATA_NAME[reference.metadataName];

    return (
      !isDefined(privatableEntity) ||
      isPrivatableEntityVisibleToCaller({
        privatableEntity,
        authContext,
        universalIdentifiersSharedWithCaller: isDefined(readPermissionFlag)
          ? findUniversalIdentifiersSharedWithCaller({
              permissionFlag: readPermissionFlag,
              authContext,
              metadataShareCacheDataMaps,
            })
          : new Set(),
      })
    );
  });
};
