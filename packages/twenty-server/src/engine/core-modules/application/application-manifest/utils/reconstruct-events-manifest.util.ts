import { type EventManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  exportFlatEntities,
  type ManifestConversion,
} from 'src/engine/core-modules/application/application-manifest/utils/export-flat-entities.util';
import { fromEventManifestToUniversalFlatEventMetadata } from 'src/engine/core-modules/application/application-manifest/converters/from-event-manifest-to-universal-flat-event-metadata.util';
import { fromFlatEventMetadataToEventManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-event-metadata-to-event-manifest.util';
import { getUnreproducedPropertiesReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unreproduced-properties-reason.util';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

const convertFlatEventMetadata = (
  flatEventMetadata: FlatEventMetadata,
): ManifestConversion<EventManifest> => {
  const manifest = fromFlatEventMetadataToEventManifest({ flatEventMetadata });
  const reason = getUnreproducedPropertiesReason({
    metadataName: 'eventMetadata',
    flatEntity: flatEventMetadata,
    reproducedUniversalFlatEntity:
      fromEventManifestToUniversalFlatEventMetadata({
        eventManifest: manifest,
        applicationUniversalIdentifier:
          flatEventMetadata.applicationUniversalIdentifier,
        now: flatEventMetadata.updatedAt,
      }),
  });

  return isDefined(reason) ? { reason } : { manifest };
};

export const reconstructEventsManifest = ({
  applicationAllFlatEntityMaps,
}: {
  applicationAllFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatEventMetadataMaps'
  >;
}) => {
  const { manifests: events, coverage } = exportFlatEntities({
    metadataName: 'eventMetadata',
    flatEntityMaps: applicationAllFlatEntityMaps.flatEventMetadataMaps,
    convert: convertFlatEventMetadata,
  });

  return { events, coverage };
};
