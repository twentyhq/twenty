import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import {
  getRecordTableWidgetLayout,
  type RecordTableWidgetLayoutViewType,
} from 'twenty-shared/utils';
import {
  IconCalendar,
  type IconComponent,
  IconLayoutKanban,
  IconList,
  IconTable,
} from 'twenty-ui/icon';
import { ViewType } from '~/generated-metadata/graphql';
export {
  getRecordTableWidgetLayout,
  getRecordTableWidgetLayoutViewType,
  RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES,
  RECORD_TABLE_WIDGET_LAYOUTS,
  type RecordTableWidgetLayout,
  type RecordTableWidgetLayoutViewType,
} from 'twenty-shared/utils';

export const RECORD_TABLE_WIDGET_LAYOUT_OPTIONS = {
  [ViewType.TABLE_WIDGET]: {
    Icon: IconTable,
    label: msg`Table`,
    description: msg`Rows and columns`,
  },
  [ViewType.KANBAN_WIDGET]: {
    Icon: IconLayoutKanban,
    label: msg`Kanban`,
    description: msg`Cards grouped by a Select field`,
  },
  [ViewType.LIST_WIDGET]: {
    Icon: IconList,
    label: msg`List`,
    description: msg`Compact list`,
  },
  [ViewType.CALENDAR_WIDGET]: {
    Icon: IconCalendar,
    label: msg`Calendar`,
    description: msg`Records by date`,
  },
} satisfies Record<
  RecordTableWidgetLayoutViewType,
  {
    Icon: IconComponent;
    label: MessageDescriptor;
    description: MessageDescriptor;
  }
>;

export const isRecordTableWidgetContentEditingSupported = (
  viewType: ViewType | null | undefined,
) => {
  const layout = getRecordTableWidgetLayout(viewType);

  // List is read-only by nature. TODO: let calendar share this setting once it has layout-specific editing rules.
  return layout === ViewType.TABLE || layout === ViewType.KANBAN;
};
