import { RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES } from '@/constants/RecordTableWidgetLayoutViewTypes';
import { type ViewType } from '@/types';

export const isRecordTableWidgetViewType = (type: `${ViewType}`) =>
  RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES.some(
    (widgetType) => widgetType === type,
  );
