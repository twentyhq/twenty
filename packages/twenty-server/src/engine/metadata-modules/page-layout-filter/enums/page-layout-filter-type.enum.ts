import { registerEnumType } from '@nestjs/graphql';

import { type PageLayoutFilterType as StoredPageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';

export const PageLayoutFilterType = {
  DATE: 'DATE',
} as const satisfies Record<
  StoredPageLayoutFilterType,
  StoredPageLayoutFilterType
>;

registerEnumType(PageLayoutFilterType, { name: 'PageLayoutFilterType' });
