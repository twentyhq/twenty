import { type ViewType } from 'twenty-shared/types';
import { getViewLayoutFromViewType } from 'twenty-shared/utils';

import { RECORD_TABLE_WIDGET_LAYOUTS } from 'src/engine/metadata-modules/page-layout/tools/constants/record-table-widget-layouts.constant';
import { type RecordTableWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/types/record-table-widget-layout.type';

export const getRecordTableWidgetLayoutFromViewType = (
  viewType: ViewType,
): RecordTableWidgetLayout | undefined =>
  RECORD_TABLE_WIDGET_LAYOUTS.find(
    (layout) => layout === getViewLayoutFromViewType(viewType),
  );
