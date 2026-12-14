import { type FilterableFieldType } from '../types/FilterableFieldType';

export const PAGE_LAYOUT_FILTER_TYPES = [
  'DATE',
  'SELECT',
  'RELATION',
] as const satisfies readonly FilterableFieldType[];
