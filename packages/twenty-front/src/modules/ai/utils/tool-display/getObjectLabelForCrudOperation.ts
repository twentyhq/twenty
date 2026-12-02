import { i18n } from '@lingui/core';

import { type RecordToolOperation } from '@/ai/types/RecordToolOperation';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isDefined } from 'twenty-shared/utils';

// generic record tools accept the object name in its singular or plural form
export const getObjectLabelForCrudOperation = ({
  operation,
  objectName,
  objectMetadataItems,
}: RecordToolOperation & {
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): string | undefined => {
  const objectMetadata = objectMetadataItems.find(
    (metadataItem) =>
      metadataItem.nameSingular === objectName ||
      metadataItem.namePlural === objectName,
  );

  if (!isDefined(objectMetadata)) {
    return undefined;
  }

  const isPluralOperation =
    operation.endsWith('_many') || operation === 'group_by';
  const objectLabel = isPluralOperation
    ? objectMetadata.labelPlural
    : objectMetadata.labelSingular;

  return objectLabel.toLocaleLowerCase(i18n.locale);
};
