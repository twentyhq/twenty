import { type AllMetadataName } from 'twenty-shared/metadata';

import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type FromToAllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';

export const buildFromToFlatEntityMapsOfMetadataNames = <
  TMetadataName extends AllMetadataName,
>({
  metadataNames,
  from,
  to,
}: {
  metadataNames: readonly TMetadataName[];
  from: Pick<
    AllUniversalFlatEntityMaps,
    MetadataToFlatEntityMapsKey<TMetadataName>
  >;
  to: Pick<
    AllUniversalFlatEntityMaps,
    MetadataToFlatEntityMapsKey<TMetadataName>
  >;
}): FromToAllUniversalFlatEntityMaps =>
  Object.fromEntries(
    metadataNames
      .map(getMetadataFlatEntityMapsKey)
      .map((flatEntityMapsKey) => [
        flatEntityMapsKey,
        { from: from[flatEntityMapsKey], to: to[flatEntityMapsKey] },
      ]),
  );
