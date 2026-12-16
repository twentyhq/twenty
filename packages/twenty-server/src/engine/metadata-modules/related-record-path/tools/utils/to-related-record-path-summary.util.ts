/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type RelatedRecordPathDTO } from 'src/engine/metadata-modules/related-record-path/dtos/related-record-path.dto';

export const toRelatedRecordPathSummary = ({
  relatedRecordPath,
  findObjectName,
  findFieldName,
}: {
  relatedRecordPath: RelatedRecordPathDTO;
  findObjectName: (objectMetadataId: string) => string | undefined;
  findFieldName: (fieldMetadataId: string) => string | undefined;
}) => {
  const objectName =
    findObjectName(relatedRecordPath.objectMetadataId) ??
    relatedRecordPath.objectMetadataId;
  const fieldNames = [
    relatedRecordPath.firstFieldMetadataId,
    relatedRecordPath.secondFieldMetadataId,
    relatedRecordPath.thirdFieldMetadataId,
  ]
    .filter(isDefined)
    .map(
      (fieldMetadataId) => findFieldName(fieldMetadataId) ?? fieldMetadataId,
    );

  return {
    ...relatedRecordPath,
    objectName,
    path: [objectName, ...fieldNames].join('.'),
  };
};
