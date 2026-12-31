import { CORE_PICTURE_MIME_TYPES } from 'twenty-shared/constants';
import { FieldMetadataType } from 'twenty-shared/types';

export const FILES_ALLOWED_MIME_TYPES_BY_FIELD_TYPE: Partial<
  Record<FieldMetadataType, readonly string[]>
> = {
  [FieldMetadataType.AVATAR]: CORE_PICTURE_MIME_TYPES,
  [FieldMetadataType.ICON]: CORE_PICTURE_MIME_TYPES,
};
