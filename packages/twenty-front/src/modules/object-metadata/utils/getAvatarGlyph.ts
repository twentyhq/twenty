import { FieldMetadataType } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isFieldAvatarValue } from '@/object-record/record-field/ui/types/guards/isFieldAvatarValue';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type RecordAvatarGlyph } from '@/object-record/types/RecordAvatarGlyph';
import { getRecordSummaryAvatarGlyph } from '@/object-record/utils/getRecordSummaryAvatarGlyph';

export const getAvatarGlyph = ({
  record,
  imageIdentifierFieldMetadataItem,
}: {
  record: ObjectRecord;
  imageIdentifierFieldMetadataItem:
    | Pick<FieldMetadataItem, 'name' | 'type'>
    | undefined;
}): RecordAvatarGlyph | undefined => {
  if (imageIdentifierFieldMetadataItem?.type !== FieldMetadataType.AVATAR) {
    return undefined;
  }

  const fieldValue = record[imageIdentifierFieldMetadataItem.name];

  if (!isFieldAvatarValue(fieldValue) || isNonEmptyArray(fieldValue.files)) {
    return undefined;
  }

  return getRecordSummaryAvatarGlyph(fieldValue);
};
