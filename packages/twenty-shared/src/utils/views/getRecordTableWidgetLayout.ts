import { getViewLayoutFromViewType } from './getViewLayoutFromViewType';
import { ViewType } from '@/types';
import { isDefined } from '@/utils/validation/isDefined';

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

// Layouts the widget can render, unlike the widget view types above: a plain LIST view still renders as a list.
export const RECORD_TABLE_WIDGET_LAYOUTS = [
  ViewType.TABLE,
  ViewType.KANBAN,
  ViewType.LIST,
  ViewType.CALENDAR,
] as const;

export type RecordTableWidgetLayout =
  (typeof RECORD_TABLE_WIDGET_LAYOUTS)[number];

export const getRecordTableWidgetLayout = (
  viewType: ViewType | null | undefined,
): RecordTableWidgetLayout =>
  RECORD_TABLE_WIDGET_LAYOUTS.find(
    (layout) =>
      isDefined(viewType) && layout === getViewLayoutFromViewType(viewType),
  ) ?? ViewType.TABLE;

export const isRecordTableWidgetViewType = (type: ViewType) =>
  RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES.some(
    (widgetType) => widgetType === type,
  );
