import { ViewType } from '@/types';

type ViewTypeValue = `${ViewType}`;

const VIEW_TYPE_TO_LAYOUT_MAPPING = {
  TABLE: ViewType.TABLE,
  KANBAN: ViewType.KANBAN,
  CALENDAR: ViewType.CALENDAR,
  LIST: ViewType.LIST,
  INBOX: ViewType.INBOX,
  FIELDS_WIDGET: ViewType.FIELDS_WIDGET,
  TABLE_WIDGET: ViewType.TABLE,
  KANBAN_WIDGET: ViewType.KANBAN,
  LIST_WIDGET: ViewType.LIST,
  CALENDAR_WIDGET: ViewType.CALENDAR,
} as const satisfies Record<ViewTypeValue, ViewTypeValue>;

export const getViewLayoutFromViewType = <TViewType extends ViewTypeValue>(
  viewType: TViewType,
) => VIEW_TYPE_TO_LAYOUT_MAPPING[viewType];
