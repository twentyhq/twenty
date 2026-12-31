import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { fromEventManifestToUniversalFlatEventMetadata } from 'src/engine/core-modules/application/application-manifest/converters/from-event-manifest-to-universal-flat-event-metadata.util';
import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { validateFlatTriggerAppEventSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-app-event-settings.util';

const EVENT_UNIVERSAL_IDENTIFIER = '7c1d2b0e-4a55-4c1b-9d6f-2f5b8a3e1c44';
const EVENT_APPLICATION_UNIVERSAL_IDENTIFIER = 'event-application';

const flatEventMetadataMaps: MetadataUniversalFlatEntityMaps<'eventMetadata'> =
  {
    byUniversalIdentifier: {
      [EVENT_UNIVERSAL_IDENTIFIER]:
        fromEventManifestToUniversalFlatEventMetadata({
          eventManifest: {
            universalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
            name: 'messageAdded',
            label: 'Message added',
          },
          applicationUniversalIdentifier:
            EVENT_APPLICATION_UNIVERSAL_IDENTIFIER,
          now: '2026-11-30T10:00:00.000Z',
        }),
    },
  };

describe('validateFlatTriggerAppEventSettings', () => {
  it('should accept an event declared by the trigger application', () => {
    expect(
      validateFlatTriggerAppEventSettings({
        universalSettings: {
          eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        },
        triggerApplicationUniversalIdentifier:
          EVENT_APPLICATION_UNIVERSAL_IDENTIFIER,
        canListenToOtherApplications: false,
        flatEventMetadataMaps,
      }),
    ).toEqual([]);
  });

  it('should reject an event that does not exist', () => {
    expect(
      validateFlatTriggerAppEventSettings({
        universalSettings: {
          eventUniversalIdentifier: '0d2b1a8c-77a4-4e2e-8f0c-3a8e9f6b4c22',
        },
        triggerApplicationUniversalIdentifier:
          EVENT_APPLICATION_UNIVERSAL_IDENTIFIER,
        canListenToOtherApplications: true,
        flatEventMetadataMaps,
      }),
    ).toHaveLength(1);
  });

  it('should reject the event of another application', () => {
    expect(
      validateFlatTriggerAppEventSettings({
        universalSettings: {
          eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        },
        triggerApplicationUniversalIdentifier: 'other-application',
        canListenToOtherApplications: false,
        flatEventMetadataMaps,
      }),
    ).toHaveLength(1);
  });

  it.each([
    [
      "accept one of Twenty's own events",
      STANDARD_EVENT_METADATA_DEFINITIONS.authSession,
      0,
    ],
    [
      'reject a record event, which has a trigger type of its own',
      STANDARD_EVENT_METADATA_DEFINITIONS.recordCreated,
      1,
    ],
  ])(
    'should %s for a target that only listens to its application',
    (_, { universalIdentifier }, expectedErrorCount) => {
      const flatEventMetadata =
        flatEventMetadataMaps.byUniversalIdentifier[
          EVENT_UNIVERSAL_IDENTIFIER
        ]!;

      expect(
        validateFlatTriggerAppEventSettings({
          universalSettings: { eventUniversalIdentifier: universalIdentifier },
          triggerApplicationUniversalIdentifier: 'other-application',
          canListenToOtherApplications: false,
          flatEventMetadataMaps: {
            byUniversalIdentifier: {
              [universalIdentifier]: {
                ...flatEventMetadata,
                universalIdentifier,
                applicationUniversalIdentifier:
                  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
              },
            },
          },
        }),
      ).toHaveLength(expectedErrorCount);
    },
  );

  it('should accept the event of another application for a workflow', () => {
    expect(
      validateFlatTriggerAppEventSettings({
        universalSettings: {
          eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
          connectedAccountId: '6f1b5a3e-3c3f-4f4a-9a43-0a7f5d6c2b11',
        },
        triggerApplicationUniversalIdentifier: 'other-application',
        canListenToOtherApplications: true,
        flatEventMetadataMaps,
      }),
    ).toEqual([]);
  });

  it('should reject a connected account that is not a UUID', () => {
    expect(
      validateFlatTriggerAppEventSettings({
        universalSettings: {
          eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
          connectedAccountId: 'my-account',
        },
        triggerApplicationUniversalIdentifier: 'other-application',
        canListenToOtherApplications: true,
        flatEventMetadataMaps,
      }),
    ).toHaveLength(1);
  });
});
