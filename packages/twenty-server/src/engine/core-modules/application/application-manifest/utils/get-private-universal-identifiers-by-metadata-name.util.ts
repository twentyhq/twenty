import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getEffectiveViewIsPrivate } from 'src/engine/metadata-modules/view/utils/get-effective-view-is-private.util';
import { PRIVATABLE_METADATA_NAMES } from 'src/engine/permissions/metadata-permissions/constants/privatable-metadata-names.constant';

export const getPrivateUniversalIdentifiersByMetadataName = (
  allFlatEntityMaps: AllFlatEntityMaps,
): PrivateUniversalIdentifiersByMetadataName => {
  const privateIdentifiers: PrivateUniversalIdentifiersByMetadataName = {
    view: new Set(),
    workflow: new Set(),
    agent: new Set(),
  };

  for (const [metadataName] of typedObjectEntries(PRIVATABLE_METADATA_NAMES)) {
    const { byUniversalIdentifier } =
      allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)];

    for (const [universalIdentifier, flatEntity] of typedObjectEntries(
      byUniversalIdentifier,
    )) {
      if (!isDefined(flatEntity)) {
        continue;
      }

      const isPrivate =
        metadataName === 'view'
          ? getEffectiveViewIsPrivate(flatEntity)
          : flatEntity.isPrivate;

      if (isPrivate) {
        privateIdentifiers[metadataName].add(universalIdentifier);
      }
    }
  }

  return privateIdentifiers;
};
