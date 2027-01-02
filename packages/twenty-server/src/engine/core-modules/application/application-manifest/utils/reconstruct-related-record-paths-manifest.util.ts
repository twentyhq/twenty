/* @license Enterprise */

import { type RelatedRecordPathManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  exportFlatEntities,
  type ManifestConversion,
} from 'src/engine/core-modules/application/application-manifest/utils/export-flat-entities.util';
import { fromFlatRelatedRecordPathToRelatedRecordPathManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-related-record-path-to-related-record-path-manifest.util';
import { fromRelatedRecordPathManifestToUniversalFlatRelatedRecordPath } from 'src/engine/core-modules/application/application-manifest/converters/from-related-record-path-manifest-to-universal-flat-related-record-path.util';
import { getUnreproducedPropertiesReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unreproduced-properties-reason.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatRelatedRecordPath } from 'src/engine/metadata-modules/flat-related-record-path/types/flat-related-record-path.type';

const convertFlatRelatedRecordPath = (
  flatRelatedRecordPath: FlatRelatedRecordPath,
): ManifestConversion<RelatedRecordPathManifest> => {
  const manifest = fromFlatRelatedRecordPathToRelatedRecordPathManifest({
    flatRelatedRecordPath,
  });
  const reason = getUnreproducedPropertiesReason({
    metadataName: 'relatedRecordPath',
    flatEntity: flatRelatedRecordPath,
    reproducedUniversalFlatEntity:
      fromRelatedRecordPathManifestToUniversalFlatRelatedRecordPath({
        relatedRecordPathManifest: manifest,
        applicationUniversalIdentifier:
          flatRelatedRecordPath.applicationUniversalIdentifier,
        now: flatRelatedRecordPath.updatedAt,
      }),
  });

  return isDefined(reason) ? { reason } : { manifest };
};

export const reconstructRelatedRecordPathsManifest = ({
  applicationAllFlatEntityMaps,
}: {
  applicationAllFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatRelatedRecordPathMaps'
  >;
}) => {
  const { manifests: relatedRecordPaths, coverage } = exportFlatEntities({
    metadataName: 'relatedRecordPath',
    flatEntityMaps: applicationAllFlatEntityMaps.flatRelatedRecordPathMaps,
    convert: convertFlatRelatedRecordPath,
  });

  return { relatedRecordPaths, coverage };
};
