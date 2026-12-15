import { registerEnumType } from '@nestjs/graphql';
import { type PageLayoutFilterType as StoredPageLayoutFilterType } from 'twenty-shared/types';

export const PageLayoutFilterType = {
  DATE: 'DATE',
  SELECT: 'SELECT',
  RELATION: 'RELATION',
} as const satisfies Record<
  StoredPageLayoutFilterType,
  StoredPageLayoutFilterType
>;

registerEnumType(PageLayoutFilterType, { name: 'PageLayoutFilterType' });
