import { isDefined } from 'twenty-shared/utils';

import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';
import { type TableFieldMetadata } from '@/ui/layout/table/types/TableFieldMetadata';

export const isSortableCoreObjectTableColumn = <TItem>(
  column: CoreObjectTableColumn<TItem>,
): column is CoreObjectTableColumn<TItem> & TableFieldMetadata<TItem> =>
  isDefined(column.fieldType);
