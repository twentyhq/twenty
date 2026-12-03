// Computed on every read, by the write of the record, or by a background job a moment after it
export const FIELD_METADATA_FORMULA_EVALUATIONS = [
  'QUERY_TIME',
  'WRITE_TIME',
  'STORED',
] as const;
