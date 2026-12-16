import { FieldMetadataType } from '../types/FieldMetadataType';
import { type PageLayoutFilterType } from '../types/PageLayoutFilterType';

export const PAGE_LAYOUT_FILTER_FIELD_TYPES: Record<
  PageLayoutFilterType,
  readonly FieldMetadataType[]
> = {
  DATE: [FieldMetadataType.DATE, FieldMetadataType.DATE_TIME],
  SELECT: [FieldMetadataType.SELECT, FieldMetadataType.MULTI_SELECT],
  RELATION: [FieldMetadataType.RELATION],
  NUMBER: [
    FieldMetadataType.NUMBER,
    FieldMetadataType.CURRENCY,
    FieldMetadataType.RATING,
  ],
  TEXT: [
    FieldMetadataType.TEXT,
    FieldMetadataType.EMAILS,
    FieldMetadataType.PHONES,
    FieldMetadataType.LINKS,
    FieldMetadataType.FULL_NAME,
  ],
  BOOLEAN: [FieldMetadataType.BOOLEAN],
};
