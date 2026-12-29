import {
  type TriggerSettings,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { isNull, isUndefined } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type MetadataFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';

const getResolvedUniversalIdentifierOrThrow = (
  universalIdentifier: string | null,
): string => {
  if (isNull(universalIdentifier)) {
    throw new FlatEntityMapsException(
      'Trigger settings reference an object or field that no longer exists',
      FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
    );
  }

  return universalIdentifier;
};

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
    ...(!isUndefined(objectMetadataUniversalIdentifier) && {
      objectMetadataId: findFlatEntityByUniversalIdentifierOrThrow({
        flatEntityMaps: flatObjectMetadataMaps,
        universalIdentifier: getResolvedUniversalIdentifierOrThrow(
          objectMetadataUniversalIdentifier,
        ),
      }).id,
    }),
    ...(isDefined(watchedFieldMetadataUniversalIdentifiers) && {
      watchedFieldMetadataIds: watchedFieldMetadataUniversalIdentifiers.map(
        (fieldMetadataUniversalIdentifier) =>
          findFlatEntityByUniversalIdentifierOrThrow({
            flatEntityMaps: flatFieldMetadataMaps,
            universalIdentifier: getResolvedUniversalIdentifierOrThrow(
              fieldMetadataUniversalIdentifier,
            ),
          }).id,
      ),
    }),
  };
};
