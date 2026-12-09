import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  isFieldMetadataSettingsOfType,
  isUniversalFieldMetadataSettingsOftype,
} from 'src/engine/metadata-modules/field-metadata/utils/is-field-metadata-settings-of-type.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

export const buildCallParticipantListingUpdates = (
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'byUniversalIdentifier'
  >,
): FlatFieldMetadata[] => {
  const callParticipantsField =
    flatFieldMetadataMaps.byUniversalIdentifier[
      STANDARD_OBJECTS.call.fields.callParticipants.universalIdentifier
    ];

  if (!isDefined(callParticipantsField)) {
    return [];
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
    return [];
  }

  const { junctionTargetFieldId: _junctionTargetFieldId, ...settingsToKeep } =
    settings;
  const {
    junctionTargetFieldUniversalIdentifier:
      _junctionTargetFieldUniversalIdentifier,
    ...universalSettingsToKeep
  } = universalSettings;

  return [
    {
      ...callParticipantsField,
      settings: settingsToKeep,
      universalSettings: universalSettingsToKeep,
    },
  ];
};
