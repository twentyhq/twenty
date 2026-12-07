import { RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES } from '@/constants/RecordTableWidgetLayoutViewTypes';
import { ViewType } from '@/types';
import { isDefined } from '@/utils/validation/isDefined';
import { getViewLayoutFromViewType } from '@/utils/views/getViewLayoutFromViewType';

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
