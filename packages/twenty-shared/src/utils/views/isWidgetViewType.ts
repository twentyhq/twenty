import { ViewType } from '@/types';
import { isRecordTableWidgetViewType } from '@/utils/views/getRecordTableWidgetLayout';

export const isWidgetViewType = (viewType: `${ViewType}`): boolean =>
  viewType === ViewType.FIELDS_WIDGET || isRecordTableWidgetViewType(viewType);
