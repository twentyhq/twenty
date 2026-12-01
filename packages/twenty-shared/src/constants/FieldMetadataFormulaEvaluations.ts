// QUERY_TIME is computed in SQL on every read; the two others are written to the column:
// WRITE_TIME by the write of its record, STORED by a background job a moment later
export const FIELD_METADATA_FORMULA_EVALUATIONS = [
  'QUERY_TIME',
  'WRITE_TIME',
  'STORED',
] as const;
