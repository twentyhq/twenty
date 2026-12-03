import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES } from 'twenty-shared/constants';
import { getRecordTableWidgetLayout } from 'twenty-shared/utils';
import {
  IconCalendar,
  type IconComponent,
  IconLayoutKanban,
  IconList,
  IconTable,
} from 'twenty-ui/icon';
import { ViewType } from '~/generated-metadata/graphql';

export type RecordTableWidgetLayoutViewType =
  (typeof RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES)[number];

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

export const getRecordTableWidgetLayoutViewType = (
  viewType: ViewType | null | undefined,
): RecordTableWidgetLayoutViewType =>
  RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES.find(
    (layoutViewType) => layoutViewType === viewType,
  ) ?? ViewType.TABLE_WIDGET;

export const isRecordTableWidgetContentEditingSupported = (
  viewType: ViewType | null | undefined,
) => {
  const layout = getRecordTableWidgetLayout(viewType);

  // List is read-only by nature. TODO: let calendar share this setting once it has layout-specific editing rules.
  return layout === ViewType.TABLE || layout === ViewType.KANBAN;
};
