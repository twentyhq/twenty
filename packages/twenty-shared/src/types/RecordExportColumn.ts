import { type AggregateOperations } from '@/types/AggregateOperations';
import { type FieldMetadataType } from '@/types/FieldMetadataType';

export type RecordExportColumn = {
  fieldName: string;
  label: string;
  type: FieldMetadataType;
  subFieldName?: string;
  relationFieldName?: string;
  // The record holds a list of related records under recordKey, joined into one cell
  relatedRecordList?: { recordKey: string; totalCountKey: string };
  aggregateOperation?: `${AggregateOperations}`;
  // Keeps only these keys of the object, or of each object in the list, the cell holds
  selectedKeys?: string[];
};
