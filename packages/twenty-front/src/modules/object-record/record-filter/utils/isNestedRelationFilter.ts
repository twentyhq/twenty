import { isObject } from '@sniptt/guards';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';

const UUID_FILTER_OPERATOR_KEYS = new Set<string>([
  'eq',
  'gt',
  'gte',
  'in',
  'is',
  'lt',
  'lte',
  'neq',
]);

export const isNestedRelationFilter = (
  filterValue: unknown,
): filterValue is RecordGqlOperationFilter =>
  isObject(filterValue) &&
  Object.keys(filterValue).some((key) => !UUID_FILTER_OPERATOR_KEYS.has(key));
