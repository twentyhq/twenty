import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { buildCallParticipantListingUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-call-participant-listing-updates.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const CALL_PARTICIPANTS_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.call.fields.callParticipants.universalIdentifier;

describe('buildCallParticipantListingUpdates', () => {
  const {
    allFlatEntityMaps: { flatFieldMetadataMaps: standardFlatFieldMetadataMaps },
  } = computeTwentyStandardApplicationAllFlatEntityMaps({
    now: '2026-12-08T00:00:00.000Z',
    workspaceId: '20202020-1111-4111-8111-111111111111',
    twentyStandardApplicationId: '20202020-2222-4222-8222-222222222222',
  });

  const getStandardFieldOrThrow = (
    universalIdentifier: string,
  ): FlatFieldMetadata => {
    const flatFieldMetadata =
      standardFlatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier];

    if (!isDefined(flatFieldMetadata)) {
      throw new Error(`Standard field ${universalIdentifier} not found`);
    }

    return flatFieldMetadata;
  };

  it('has nothing to update on a workspace created from the current definition', () => {
    expect(
      buildCallParticipantListingUpdates(standardFlatFieldMetadataMaps),
    ).toEqual([]);
  });

  it('stops resolving call participants through the linked person', () => {
    const callParticipantsField = getStandardFieldOrThrow(
      CALL_PARTICIPANTS_FIELD_UNIVERSAL_IDENTIFIER,
    );
    const personField = getStandardFieldOrThrow(
      STANDARD_OBJECTS.callParticipant.fields.person.universalIdentifier,
    );

    expect(
      buildCallParticipantListingUpdates({
        byUniversalIdentifier: {
          [CALL_PARTICIPANTS_FIELD_UNIVERSAL_IDENTIFIER]: {
            ...callParticipantsField,
            settings: {
              relationType: RelationType.ONE_TO_MANY,
              junctionTargetFieldId: personField.id,
            },
            universalSettings: {
              relationType: RelationType.ONE_TO_MANY,
              junctionTargetFieldUniversalIdentifier:
                personField.universalIdentifier,
            },
          },
        },
      }),
    ).toEqual([callParticipantsField]);
  });

  it('has nothing to update before the call objects exist', () => {
    expect(
      buildCallParticipantListingUpdates({ byUniversalIdentifier: {} }),
    ).toEqual([]);
  });
});
