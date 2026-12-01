import { ViewType } from 'twenty-shared/types';

import { type RecordTableWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/types/record-table-widget-layout.type';

export const RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT: Record<
  RecordTableWidgetLayout,
  ViewType
> = {
  TABLE: ViewType.TABLE_WIDGET,
  KANBAN: ViewType.KANBAN_WIDGET,
  LIST: ViewType.LIST_WIDGET,
  CALENDAR: ViewType.CALENDAR_WIDGET,
};
