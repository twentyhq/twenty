import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  isFieldMetadataSettingsOfType,
  isUniversalFieldMetadataSettingsOftype,
} from 'src/engine/metadata-modules/field-metadata/utils/is-field-metadata-settings-of-type.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

type FlatObjectMetadataByUniversalIdentifier = Pick<
  FlatEntityMaps<FlatObjectMetadata>,
  'byUniversalIdentifier'
>;

type FlatFieldMetadataByUniversalIdentifier = Pick<
  FlatEntityMaps<FlatFieldMetadata>,
  'byUniversalIdentifier'
>;

const CALL_PARTICIPANT_DISPLAY_NAME_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.callParticipant.fields.displayName.universalIdentifier;

const buildCallParticipantsFieldWithoutJunctionTarget = (
  flatFieldMetadataMaps: FlatFieldMetadataByUniversalIdentifier,
): FlatFieldMetadata | undefined => {
  const callParticipantsField =
    flatFieldMetadataMaps.byUniversalIdentifier[
      STANDARD_OBJECTS.call.fields.callParticipants.universalIdentifier
    ];

  if (!isDefined(callParticipantsField)) {
    return undefined;
  }

  const { settings, universalSettings } = callParticipantsField;

  if (
    !isFieldMetadataSettingsOfType(settings, FieldMetadataType.RELATION) ||
    !isUniversalFieldMetadataSettingsOftype(
      universalSettings,
      FieldMetadataType.RELATION,
    ) ||
    !isDefined(universalSettings.junctionTargetFieldUniversalIdentifier)
  ) {
    return undefined;
  }

  const { junctionTargetFieldId: _junctionTargetFieldId, ...settingsToKeep } =
    settings;
  const {
    junctionTargetFieldUniversalIdentifier:
      _junctionTargetFieldUniversalIdentifier,
    ...universalSettingsToKeep
  } = universalSettings;

  return {
    ...callParticipantsField,
    settings: settingsToKeep,
    universalSettings: universalSettingsToKeep,
  };
};

const buildCallParticipantObjectLabelledByDisplayName = ({
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  flatObjectMetadataMaps: FlatObjectMetadataByUniversalIdentifier;
  flatFieldMetadataMaps: FlatFieldMetadataByUniversalIdentifier;
}): FlatObjectMetadata | undefined => {
  const callParticipantObject =
    flatObjectMetadataMaps.byUniversalIdentifier[
      STANDARD_OBJECTS.callParticipant.universalIdentifier
    ];
  const displayNameField =
    flatFieldMetadataMaps.byUniversalIdentifier[
      CALL_PARTICIPANT_DISPLAY_NAME_FIELD_UNIVERSAL_IDENTIFIER
    ];

  if (
    !isDefined(callParticipantObject) ||
    !isDefined(displayNameField) ||
    callParticipantObject.labelIdentifierFieldMetadataUniversalIdentifier ===
      CALL_PARTICIPANT_DISPLAY_NAME_FIELD_UNIVERSAL_IDENTIFIER
  ) {
    return undefined;
  }

  return {
    ...callParticipantObject,
    labelIdentifierFieldMetadataId: displayNameField.id,
    labelIdentifierFieldMetadataUniversalIdentifier:
      CALL_PARTICIPANT_DISPLAY_NAME_FIELD_UNIVERSAL_IDENTIFIER,
  };
};

export const buildCallParticipantListingUpdates = ({
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  flatObjectMetadataMaps: FlatObjectMetadataByUniversalIdentifier;
  flatFieldMetadataMaps: FlatFieldMetadataByUniversalIdentifier;
}): {
  fieldMetadatasToUpdate: FlatFieldMetadata[];
  objectMetadatasToUpdate: FlatObjectMetadata[];
} => ({
  fieldMetadatasToUpdate: [
    buildCallParticipantsFieldWithoutJunctionTarget(flatFieldMetadataMaps),
  ].filter(isDefined),
  objectMetadatasToUpdate: [
    buildCallParticipantObjectLabelledByDisplayName({
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
  ].filter(isDefined),
});
