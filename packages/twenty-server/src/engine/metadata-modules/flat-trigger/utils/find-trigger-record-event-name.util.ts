import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';

export const findTriggerRecordEventName = ({
  flatTrigger,
  flatObjectMetadataMaps,
}: {
  flatTrigger: FlatTrigger;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
}): string | null => {
  if (!isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT')) {
    return null;
  }

  const { objectMetadataUniversalIdentifier, action } =
    flatTrigger.universalSettings;
  const flatObjectMetadata = isDefined(objectMetadataUniversalIdentifier)
    ? flatObjectMetadataMaps.byUniversalIdentifier[
        objectMetadataUniversalIdentifier
      ]
    : undefined;

  return isDefined(flatObjectMetadata) && isDefined(action)
    ? `${flatObjectMetadata.nameSingular}.${action}`
    : null;
};
