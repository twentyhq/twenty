import {
  type TriggerSettings,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';

export const fromUniversalTriggerSettingsToTriggerSettings = ({
  universalSettings,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  universalSettings: UniversalTriggerSettings;
  flatObjectMetadataMaps: MetadataFlatEntityMaps<'objectMetadata'>;
  flatFieldMetadataMaps: MetadataFlatEntityMaps<'fieldMetadata'>;
}): TriggerSettings => {
  if (
    !('objectMetadataUniversalIdentifier' in universalSettings) &&
    !('watchedFieldMetadataUniversalIdentifiers' in universalSettings)
  ) {
    return universalSettings;
  }

  const {
    objectMetadataUniversalIdentifier,
    watchedFieldMetadataUniversalIdentifiers,
    ...settings
  } = universalSettings;

  return {
    ...settings,
    // An unresolved (null) reference never matches, so it throws like a missing one
    ...(objectMetadataUniversalIdentifier !== undefined && {
      objectMetadataId: findFlatEntityByUniversalIdentifierOrThrow({
        flatEntityMaps: flatObjectMetadataMaps,
        universalIdentifier: objectMetadataUniversalIdentifier ?? '',
      }).id,
    }),
    ...(isDefined(watchedFieldMetadataUniversalIdentifiers) && {
      watchedFieldMetadataIds: watchedFieldMetadataUniversalIdentifiers.map(
        (fieldMetadataUniversalIdentifier) =>
          findFlatEntityByUniversalIdentifierOrThrow({
            flatEntityMaps: flatFieldMetadataMaps,
            universalIdentifier: fieldMetadataUniversalIdentifier ?? '',
          }).id,
      ),
    }),
  };
};
