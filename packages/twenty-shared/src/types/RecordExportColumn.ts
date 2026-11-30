import { type FieldMetadataType } from '@/types/FieldMetadataType';

export type RecordExportColumn = {
  fieldName: string;
  label: string;
  type: FieldMetadataType;
  subFieldName?: string;
  // Set when the column reads a field of the record a many-to-one relation points to
  relationFieldName?: string;
};
