import { ViewType } from '@/types';
import { getRecordTableWidgetLayout } from '@/utils/views/getRecordTableWidgetLayout';

export const isRecordTableWidgetContentEditingSupported = (
  viewType: ViewType | null | undefined,
) => {
  const layout = getRecordTableWidgetLayout(viewType);

  // List is read-only by nature. TODO: let calendar share this setting once it has layout-specific editing rules.
  return layout === ViewType.TABLE || layout === ViewType.KANBAN;
};
