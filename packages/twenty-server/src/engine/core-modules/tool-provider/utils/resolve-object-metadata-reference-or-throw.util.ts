import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';
import {
  ObjectMetadataException,
  ObjectMetadataExceptionCode,
} from 'src/engine/metadata-modules/object-metadata/object-metadata.exception';

// Tools take an object by name or by id; the id wins when both are given
export const resolveObjectMetadataReferenceOrThrow = ({
  objectMetadataId,
  objectName,
  flatObjectMetadataMaps,
  argumentName = 'objectName',
}: {
  objectMetadataId?: string | null;
  objectName?: string | null;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  argumentName?: string;
}): string => {
  if (isDefined(objectMetadataId)) {
    return objectMetadataId;
  }

  if (!isNonEmptyString(objectName)) {
    throw new ObjectMetadataException(
      `Provide ${argumentName}, or the object's id.`,
      ObjectMetadataExceptionCode.INVALID_OBJECT_INPUT,
    );
  }

  const resolvedObjectMetadataId = getObjectMetadataIdByName({
    flatObjectMetadataMaps,
    objectName,
  });

  if (!isDefined(resolvedObjectMetadataId)) {
    throw new ObjectMetadataException(
      `Object "${objectName}" not found. list_object_metadata_names lists the objects of this workspace.`,
      ObjectMetadataExceptionCode.OBJECT_METADATA_NOT_FOUND,
    );
  }

  return resolvedObjectMetadataId;
};
