import { ViewType } from 'twenty-shared/types';
import { isRecordTableWidgetViewType } from 'twenty-shared/utils';

export const getViewTypeKind = (type: ViewType) => {
  if (type === ViewType.FIELDS_WIDGET) {
    return 'fieldsWidget';
  }

  return isRecordTableWidgetViewType(type) ? 'recordTableWidget' : 'view';
};
