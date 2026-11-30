// QUERY_TIME formulas are computed in SQL on every read, STORED ones are written to the column
export const FIELD_METADATA_FORMULA_EVALUATIONS = [
  'QUERY_TIME',
  'STORED',
] as const;
