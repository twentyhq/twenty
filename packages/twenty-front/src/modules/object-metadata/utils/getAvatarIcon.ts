import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isFieldIconValue } from '@/object-record/record-field/ui/types/guards/isFieldIconValue';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type RecordAvatarIcon } from '@/object-record/types/RecordAvatarIcon';

export const getAvatarIcon = ({
  record,
  imageIdentifierFieldMetadataItem,
}: {
  record: ObjectRecord;
  imageIdentifierFieldMetadataItem:
    | Pick<FieldMetadataItem, 'name' | 'type'>
    | undefined;
}): RecordAvatarIcon | undefined => {
  if (imageIdentifierFieldMetadataItem?.type !== FieldMetadataType.ICON) {
    return undefined;
  }

  const fieldValue = record[imageIdentifierFieldMetadataItem.name];

  if (!isFieldIconValue(fieldValue) || !isNonEmptyString(fieldValue.name)) {
    return undefined;
  }

  return {
    name: fieldValue.name,
    color: fieldValue.color,
    backgroundColor: fieldValue.backgroundColor,
  };
};
