import { ViewType } from 'twenty-shared/types';

export const RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT = {
  TABLE: ViewType.TABLE_WIDGET,
  KANBAN: ViewType.KANBAN_WIDGET,
  LIST: ViewType.LIST_WIDGET,
  CALENDAR: ViewType.CALENDAR_WIDGET,
} as const satisfies Record<string, ViewType>;
