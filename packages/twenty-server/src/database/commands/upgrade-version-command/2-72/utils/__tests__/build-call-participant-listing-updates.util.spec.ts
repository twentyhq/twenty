import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { buildCallParticipantListingUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-call-participant-listing-updates.util';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const CALL_PARTICIPANTS_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.call.fields.callParticipants.universalIdentifier;
const CALL_PARTICIPANT_OBJECT_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.callParticipant.universalIdentifier;
const CALL_PARTICIPANT_FIELDS = STANDARD_OBJECTS.callParticipant.fields;

const replaceFlatEntity = <TFlatEntity extends SyncableFlatEntity>({
  flatEntityMaps,
  flatEntity,
}: {
  flatEntityMaps: FlatEntityMaps<TFlatEntity>;
  flatEntity: TFlatEntity;
}): FlatEntityMaps<TFlatEntity> => ({
  ...flatEntityMaps,
  byUniversalIdentifier: {
    ...flatEntityMaps.byUniversalIdentifier,
    [flatEntity.universalIdentifier]: flatEntity,
  },
});

describe('buildCallParticipantListingUpdates', () => {
  const {
    allFlatEntityMaps: {
      flatObjectMetadataMaps: standardFlatObjectMetadataMaps,
      flatFieldMetadataMaps: standardFlatFieldMetadataMaps,
    },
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

  const getStandardCallParticipantObjectOrThrow = (): FlatObjectMetadata => {
    const flatObjectMetadata =
      standardFlatObjectMetadataMaps.byUniversalIdentifier[
        CALL_PARTICIPANT_OBJECT_UNIVERSAL_IDENTIFIER
      ];

    if (!isDefined(flatObjectMetadata)) {
      throw new Error('Standard callParticipant object not found');
    }

    return flatObjectMetadata;
  };

  const buildFlatMapsCreatedBeforeTheChange = () => {
    const callParticipantsField = getStandardFieldOrThrow(
      CALL_PARTICIPANTS_FIELD_UNIVERSAL_IDENTIFIER,
    );
    const personField = getStandardFieldOrThrow(
      CALL_PARTICIPANT_FIELDS.person.universalIdentifier,
    );
    const handleField = getStandardFieldOrThrow(
      CALL_PARTICIPANT_FIELDS.handle.universalIdentifier,
    );

    return {
      flatFieldMetadataMaps: replaceFlatEntity({
        flatEntityMaps: standardFlatFieldMetadataMaps,
        flatEntity: {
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
      }),
      flatObjectMetadataMaps: replaceFlatEntity({
        flatEntityMaps: standardFlatObjectMetadataMaps,
        flatEntity: {
          ...getStandardCallParticipantObjectOrThrow(),
          labelIdentifierFieldMetadataId: handleField.id,
          labelIdentifierFieldMetadataUniversalIdentifier:
            handleField.universalIdentifier,
        },
      }),
    };
  };

  it('has nothing to update on a workspace created from the current definition', () => {
    expect(
      buildCallParticipantListingUpdates({
        flatObjectMetadataMaps: standardFlatObjectMetadataMaps,
        flatFieldMetadataMaps: standardFlatFieldMetadataMaps,
      }),
    ).toEqual({ fieldMetadatasToUpdate: [], objectMetadatasToUpdate: [] });
  });

  it('stops resolving call participants through the linked person', () => {
    const { fieldMetadatasToUpdate } = buildCallParticipantListingUpdates(
      buildFlatMapsCreatedBeforeTheChange(),
    );

    expect(fieldMetadatasToUpdate).toHaveLength(1);
    expect(fieldMetadatasToUpdate[0]).toMatchObject({
      universalIdentifier: CALL_PARTICIPANTS_FIELD_UNIVERSAL_IDENTIFIER,
    });
    expect(fieldMetadatasToUpdate[0].settings).toEqual(
      getStandardFieldOrThrow(CALL_PARTICIPANTS_FIELD_UNIVERSAL_IDENTIFIER)
        .settings,
    );
    expect(fieldMetadatasToUpdate[0].universalSettings).toEqual(
      getStandardFieldOrThrow(CALL_PARTICIPANTS_FIELD_UNIVERSAL_IDENTIFIER)
        .universalSettings,
    );
  });

  it('labels call participants by their display name', () => {
    const { objectMetadatasToUpdate } = buildCallParticipantListingUpdates(
      buildFlatMapsCreatedBeforeTheChange(),
    );

    expect(objectMetadatasToUpdate).toHaveLength(1);
    expect(objectMetadatasToUpdate[0]).toMatchObject({
      universalIdentifier: CALL_PARTICIPANT_OBJECT_UNIVERSAL_IDENTIFIER,
      labelIdentifierFieldMetadataId: getStandardFieldOrThrow(
        CALL_PARTICIPANT_FIELDS.displayName.universalIdentifier,
      ).id,
      labelIdentifierFieldMetadataUniversalIdentifier:
        CALL_PARTICIPANT_FIELDS.displayName.universalIdentifier,
    });
  });

  it('has nothing to update before the call objects exist', () => {
    expect(
      buildCallParticipantListingUpdates({
        flatObjectMetadataMaps: {
          ...standardFlatObjectMetadataMaps,
          byUniversalIdentifier: {},
        },
        flatFieldMetadataMaps: {
          ...standardFlatFieldMetadataMaps,
          byUniversalIdentifier: {},
        },
      }),
    ).toEqual({ fieldMetadatasToUpdate: [], objectMetadatasToUpdate: [] });
  });
});
