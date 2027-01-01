import { type AllMetadataName } from 'twenty-shared/metadata';

import { createExportCoverage } from 'src/engine/core-modules/application/application-manifest/utils/create-export-coverage.util';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export type ManifestConversion<TManifest> =
  | { manifest: TManifest }
  | { reason: string };

export const exportFlatEntities = <
  TFlatEntity extends SyncableFlatEntity,
  TManifest,
>({
  metadataName,
  flatEntityMaps,
  convert,
  coverage = createExportCoverage(),
}: {
  metadataName: AllMetadataName;
  flatEntityMaps: UniversalFlatEntityMaps<TFlatEntity>;
  convert: (flatEntity: TFlatEntity) => ManifestConversion<TManifest>;
  coverage?: ReturnType<typeof createExportCoverage>;
}) => {
  const manifests: TManifest[] = [];

  for (const flatEntity of sortFlatEntitiesByUniversalIdentifier(
    flatEntityMaps,
  )) {
    const conversion = convert(flatEntity);

    if ('reason' in conversion) {
      coverage.addUnsupported(metadataName, flatEntity, conversion.reason);
      continue;
    }

    coverage.addExported(metadataName, flatEntity);
    manifests.push(conversion.manifest);
  }

  return { manifests, coverage: coverage.entries };
};
