import { registerEnumType } from '@nestjs/graphql';
import { type PageLayoutFilterType as StoredPageLayoutFilterType } from 'twenty-shared/types';

export const PageLayoutFilterType = {
  DATE: 'DATE',
  SELECT: 'SELECT',
  RELATION: 'RELATION',
  NUMBER: 'NUMBER',
} as const satisfies Record<
  StoredPageLayoutFilterType,
  StoredPageLayoutFilterType
>;

registerEnumType(PageLayoutFilterType, { name: 'PageLayoutFilterType' });
