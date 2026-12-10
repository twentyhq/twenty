import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import {
  getPrivatableEntityReferences,
  type UniversalFlatEntity,
} from 'src/engine/permissions/metadata-permissions/utils/get-privatable-entity-references.util';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import {
  findMetadataUniversalIdentifiersSharedWithCaller,
  type MetadataShareCacheDataMaps,
} from 'src/engine/permissions/metadata-share/utils/find-metadata-universal-identifiers-shared-with-caller.util';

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

    return (
      !isDefined(privatableEntity) ||
      isPrivatableEntityVisibleToCaller({ privatableEntity, authContext }) ||
      findMetadataUniversalIdentifiersSharedWithCaller({
        metadataName: reference.metadataName,
        authContext,
        metadataShareCacheDataMaps,
      }).has(reference.universalIdentifier)
    );
  });
};
