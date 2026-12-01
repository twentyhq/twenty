import { type EventManifest } from 'twenty-shared/application';

import { fromEventManifestToUniversalFlatEventMetadata } from 'src/engine/core-modules/application/application-manifest/converters/from-event-manifest-to-universal-flat-event-metadata.util';
import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { reconstructEventsManifest } from 'src/engine/core-modules/application/application-manifest/utils/reconstruct-events-manifest.util';
import { ApplicationExportCoverageStatus } from 'src/engine/core-modules/application/enums/application-export-coverage-status.enum';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';

const APP_UNIVERSAL_IDENTIFIER = '10000000-0000-4000-8000-000000000001';
const NOW = '2026-11-30T10:00:00.000Z';
const MESSAGE_ADDED_EVENT_UNIVERSAL_IDENTIFIER =
  '20000000-0000-4000-8000-000000000001';

const MESSAGE_ADDED_EVENT_MANIFEST: EventManifest = {
  universalIdentifier: MESSAGE_ADDED_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageAdded',
  label: 'Message added',
  description: 'A message was added to a conversation',
  icon: 'IconMessage',
  schema: {
    type: 'object',
    properties: { text: { type: 'string', label: 'Text' } },
  },
};

const flatEventMetadata: FlatEventMetadata = {
  ...fromEventManifestToUniversalFlatEventMetadata({
    eventManifest: MESSAGE_ADDED_EVENT_MANIFEST,
    applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    now: NOW,
  }),
  id: 'event-id',
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
};

describe('reconstructEventsManifest', () => {
  it('should export an application event as declared', () => {
    const { events, coverage } = reconstructEventsManifest({
      applicationAllFlatEntityMaps: {
        flatEventMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
          flatEntities: [flatEventMetadata],
          flatEntityMaps: createEmptyAllFlatEntityMaps().flatEventMetadataMaps,
        }),
      },
    });

    expect(events).toEqual([MESSAGE_ADDED_EVENT_MANIFEST]);
    expect(coverage).toEqual([
      {
        metadataName: 'eventMetadata',
        universalIdentifier: MESSAGE_ADDED_EVENT_UNIVERSAL_IDENTIFIER,
        status: ApplicationExportCoverageStatus.EXPORTED,
      },
    ]);
  });
});
