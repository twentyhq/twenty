// An aggregate reads the records of a one-to-many relation, so only a stored formula can use one
export const FORMULA_AGGREGATE_FUNCTION_NAMES = [
  'count',
  'countUnique',
  'sum',
  'avg',
  'min',
  'max',
  'join',
  'first',
  'last',
] as const;
