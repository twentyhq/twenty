import { type EventManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromEventManifestToUniversalFlatEventMetadata } from 'src/engine/core-modules/application/application-manifest/converters/from-event-manifest-to-universal-flat-event-metadata.util';
import { fromFlatEventMetadataToEventManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-event-metadata-to-event-manifest.util';
import { type ApplicationExportCoverageEntry } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { buildExportedCoverageEntry } from 'src/engine/core-modules/application/application-manifest/utils/build-exported-coverage-entry.util';
import { getUnreproducedPropertiesReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unreproduced-properties-reason.util';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

const convertFlatEventMetadata = (
  flatEventMetadata: FlatEventMetadata,
): { manifest: EventManifest } | { reason: string } => {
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
}): {
  events: EventManifest[];
  coverage: ApplicationExportCoverageEntry[];
} => {
  const events: EventManifest[] = [];
  const coverage: ApplicationExportCoverageEntry[] = [];

  for (const flatEventMetadata of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatEventMetadataMaps,
  )) {
    const conversion = convertFlatEventMetadata(flatEventMetadata);

    if ('reason' in conversion) {
      coverage.push({
        metadataName: 'eventMetadata',
        universalIdentifier: flatEventMetadata.universalIdentifier,
        status: ApplicationExportCoverageStatus.UNSUPPORTED,
        reason: conversion.reason,
      });
      continue;
    }

    coverage.push(
      buildExportedCoverageEntry({
        metadataName: 'eventMetadata',
        flatEntity: flatEventMetadata,
      }),
    );
    events.push(conversion.manifest);
  }

  return { events, coverage };
};
