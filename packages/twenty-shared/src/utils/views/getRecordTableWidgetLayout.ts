import {
  getViewLayoutFromViewType,
  RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT,
} from './getViewLayoutFromViewType';
import { ViewType } from '@/types';
import { typedObjectEntries } from '@/utils/typed-object-entries';
import { isDefined } from '@/utils/validation/isDefined';

export const RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES = Object.values(
  RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT,
);

export type RecordTableWidgetLayoutViewType =
  (typeof RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES)[number];

export const getRecordTableWidgetLayoutViewType = (
  viewType: ViewType | null | undefined,
): RecordTableWidgetLayoutViewType =>
  RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES.find(
    (layoutViewType) => layoutViewType === viewType,
  ) ?? ViewType.TABLE_WIDGET;

export const RECORD_TABLE_WIDGET_LAYOUTS = typedObjectEntries(
  RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT,
).map(([layout]) => layout);

export type RecordTableWidgetLayout =
  keyof typeof RECORD_TABLE_WIDGET_VIEW_TYPE_BY_LAYOUT;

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
