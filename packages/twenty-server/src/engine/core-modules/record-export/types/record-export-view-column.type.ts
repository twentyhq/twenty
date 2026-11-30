import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

export type RecordExportViewColumn = {
  field: FlatFieldMetadata;
  label: string;
  // A field of the record the many-to-one relation field points to
  lookupTargetField?: FlatFieldMetadata;
};
