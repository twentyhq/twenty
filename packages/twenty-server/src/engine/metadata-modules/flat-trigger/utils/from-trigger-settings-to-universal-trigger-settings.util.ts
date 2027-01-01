import {
  type TriggerSettings,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export const fromTriggerSettingsToUniversalTriggerSettings = ({
  settings,
  objectMetadataUniversalIdentifierById,
  fieldMetadataUniversalIdentifierById,
}: {
  settings: TriggerSettings;
  objectMetadataUniversalIdentifierById: Partial<Record<string, string>>;
  fieldMetadataUniversalIdentifierById: Partial<Record<string, string>>;
}): UniversalTriggerSettings => {
  if (
    !('objectMetadataId' in settings) &&
    !('watchedFieldMetadataIds' in settings)
  ) {
    return settings;
  }

  const { objectMetadataId, watchedFieldMetadataIds, ...universalSettings } =
    settings;

  // Unresolved ids become null so the validator rejects them and they never match
  return {
    ...universalSettings,
    ...(objectMetadataId !== undefined && {
      objectMetadataUniversalIdentifier: isDefined(objectMetadataId)
        ? (objectMetadataUniversalIdentifierById[objectMetadataId] ?? null)
        : null,
    }),
    ...(isDefined(watchedFieldMetadataIds) && {
      watchedFieldMetadataUniversalIdentifiers: watchedFieldMetadataIds.map(
        (fieldMetadataId) =>
          fieldMetadataUniversalIdentifierById[fieldMetadataId] ?? null,
      ),
    }),
  };
};
