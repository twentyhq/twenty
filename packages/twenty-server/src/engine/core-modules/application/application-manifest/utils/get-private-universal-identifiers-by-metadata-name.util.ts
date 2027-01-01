import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { PRIVATABLE_METADATA_NAMES } from 'src/engine/permissions/metadata-permissions/constants/privatable-metadata-names.constant';

export const getPrivateUniversalIdentifiersByMetadataName = (
  allFlatEntityMaps: AllFlatEntityMaps,
): PrivateUniversalIdentifiersByMetadataName => {
  const privateIdentifiers: PrivateUniversalIdentifiersByMetadataName = {
    pageLayout: new Set(),
    pageLayoutTab: new Set(),
    pageLayoutFilter: new Set(),
    view: new Set(),
    workflow: new Set(),
    agent: new Set(),
    trigger: new Set(),
  };

  for (const [metadataName] of typedObjectEntries(PRIVATABLE_METADATA_NAMES)) {
    const { byUniversalIdentifier } =
      allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)];

    for (const [universalIdentifier, flatEntity] of typedObjectEntries(
      byUniversalIdentifier,
    )) {
      if (isDefined(flatEntity) && flatEntity.isPrivate) {
        privateIdentifiers[metadataName].add(universalIdentifier);
      }
    }
  }

  for (const metadataName of ['pageLayoutTab', 'pageLayoutFilter'] as const) {
    for (const part of Object.values(
      allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)]
        .byUniversalIdentifier,
    )) {
      if (
        isDefined(part) &&
        privateIdentifiers.pageLayout.has(part.pageLayoutUniversalIdentifier)
      ) {
        privateIdentifiers[metadataName].add(part.universalIdentifier);
      }
    }
  }

  return privateIdentifiers;
};
