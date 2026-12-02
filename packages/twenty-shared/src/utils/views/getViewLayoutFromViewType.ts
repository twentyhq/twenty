import { ViewType } from '@/types';
import { typedObjectEntries } from '@/utils/typed-object-entries';

type ViewTypeValue = `${ViewType}`;

export const RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT = {
  TABLE: ViewType.TABLE_WIDGET,
  KANBAN: ViewType.KANBAN_WIDGET,
  LIST: ViewType.LIST_WIDGET,
  CALENDAR: ViewType.CALENDAR_WIDGET,
} as const satisfies Partial<Record<ViewTypeValue, ViewType>>;

const layoutByWidgetViewType = new Map<ViewTypeValue, ViewTypeValue>(
  typedObjectEntries(RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT).map(
    ([layout, type]) => [type, layout],
  ),
);

export const getViewLayoutFromViewType = (
  viewType: ViewTypeValue,
): ViewTypeValue => layoutByWidgetViewType.get(viewType) ?? viewType;
