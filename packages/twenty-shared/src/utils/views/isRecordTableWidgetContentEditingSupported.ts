import { ViewType } from '@/types';
import { getRecordTableWidgetLayout } from '@/utils/views/getRecordTableWidgetLayout';

export const isRecordTableWidgetContentEditingSupported = (
  viewType: ViewType | null | undefined,
) => {
  const layout = getRecordTableWidgetLayout(viewType);

  return layout === ViewType.TABLE || layout === ViewType.KANBAN;
};
