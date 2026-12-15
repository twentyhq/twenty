import { type FilterableFieldType } from '../types/FilterableFieldType';

export const PAGE_LAYOUT_FILTER_TYPES = [
  'DATE',
  'SELECT',
  'RELATION',
  'NUMBER',
  'TEXT',
] as const satisfies readonly FilterableFieldType[];
