import { ALL_METADATA_NAME } from 'twenty-shared/metadata';

import { type FlatEntityMapsCacheKeyName } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getPrivatableReferences } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-references.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

export const getPrivatableFlatEntityMapsKeysToLoad = (
  flatMapsKeys: FlatEntityMapsCacheKeyName[],
) => {
  const requestedFlatMapsKeys = new Set<string>(flatMapsKeys);

  const privatableMetadataNames = new Set(
    Object.values(ALL_METADATA_NAME)
      .filter((metadataName) =>
        requestedFlatMapsKeys.has(getMetadataFlatEntityMapsKey(metadataName)),
      )
      .flatMap((metadataName) => [
        ...(isPrivatableMetadataName(metadataName) ? [metadataName] : []),
        ...getPrivatableReferences(metadataName).map(
          (reference) => reference.metadataName,
        ),
      ]),
  );

  return [...privatableMetadataNames].map((metadataName) =>
    getMetadataFlatEntityMapsKey(metadataName),
  );
};
