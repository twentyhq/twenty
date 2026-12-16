import { ViewType } from '@/types';

// Declaration order is the order layouts are offered in the pickers.
export const RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES = [
  ViewType.TABLE_WIDGET,
  ViewType.KANBAN_WIDGET,
  ViewType.LIST_WIDGET,
  ViewType.CALENDAR_WIDGET,
] as const;
