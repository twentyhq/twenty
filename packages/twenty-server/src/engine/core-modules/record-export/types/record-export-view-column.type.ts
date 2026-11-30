import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

export type RecordExportViewColumn = {
  field: FlatFieldMetadata;
  label: string;
  lookupTargetField?: FlatFieldMetadata;
};
