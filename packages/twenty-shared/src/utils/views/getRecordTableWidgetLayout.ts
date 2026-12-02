import { ViewType } from '@/types';
import { isDefined } from '@/utils/validation/isDefined';
import { getViewLayoutFromViewType } from '@/utils/views/getViewLayoutFromViewType';

// Declaration order is the order layouts are offered in the pickers.
export const RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES = [
  ViewType.TABLE_WIDGET,
  ViewType.KANBAN_WIDGET,
  ViewType.LIST_WIDGET,
  ViewType.CALENDAR_WIDGET,
] as const;

export type RecordTableWidgetLayoutViewType =
  (typeof RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES)[number];

export const getRecordTableWidgetLayoutViewType = (
  viewType: ViewType | null | undefined,
): RecordTableWidgetLayoutViewType =>
  RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES.find(
    (layoutViewType) => layoutViewType === viewType,
  ) ?? ViewType.TABLE_WIDGET;

const RECORD_TABLE_WIDGET_LAYOUTS = RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES.map(
  (viewType) => getViewLayoutFromViewType(viewType),
);

export type RecordTableWidgetLayout =
  (typeof RECORD_TABLE_WIDGET_LAYOUTS)[number];

export const getRecordTableWidgetLayout = (
  viewType: ViewType | null | undefined,
): RecordTableWidgetLayout => {
  const viewLayout = isDefined(viewType)
    ? getViewLayoutFromViewType(viewType)
    : undefined;
  return (
    RECORD_TABLE_WIDGET_LAYOUTS.find((layout) => layout === viewLayout) ??
    ViewType.TABLE
  );
};

export const isRecordTableWidgetViewType = (type: `${ViewType}`) =>
  RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES.some(
    (widgetType) => widgetType === type,
  );
