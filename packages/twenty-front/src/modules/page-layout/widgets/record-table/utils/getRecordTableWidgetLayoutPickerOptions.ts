import {
  RECORD_TABLE_WIDGET_LAYOUT_OPTIONS,
  type RecordTableWidgetLayoutViewType,
} from '@/page-layout/widgets/record-table/types/RecordTableWidgetLayoutViewType';
import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';
import { ViewType } from '~/generated-metadata/graphql';

export type RecordTableWidgetLayoutPickerOption = {
  viewType: RecordTableWidgetLayoutViewType;
  Icon: IconComponent;
  label: MessageDescriptor;
  description: MessageDescriptor;
  isDisabled: boolean;
  unavailableReason?: MessageDescriptor;
};

type GetRecordTableWidgetLayoutPickerOptionsParams = {
  isKanbanAvailable: boolean;
  isCalendarAvailable: boolean;
};

export const getRecordTableWidgetLayoutPickerOptions = ({
  isKanbanAvailable,
  isCalendarAvailable,
}: GetRecordTableWidgetLayoutPickerOptionsParams): RecordTableWidgetLayoutPickerOption[] => {
  const unavailableReasonByViewType: Partial<
    Record<RecordTableWidgetLayoutViewType, MessageDescriptor>
  > = {
    ...(isKanbanAvailable
      ? {}
      : { [ViewType.KANBAN_WIDGET]: msg`Needs a Select field` }),
    ...(isCalendarAvailable
      ? {}
      : { [ViewType.CALENDAR_WIDGET]: msg`Needs a Date field` }),
  };

  return RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES.map((viewType) => {
    const unavailableReason = unavailableReasonByViewType[viewType];

    return {
      viewType,
      ...RECORD_TABLE_WIDGET_LAYOUT_OPTIONS[viewType],
      isDisabled: isDefined(unavailableReason),
      unavailableReason,
    };
  });
};

export const getSelectableLayoutViewTypes = (
  layoutOptions: RecordTableWidgetLayoutPickerOption[],
): RecordTableWidgetLayoutViewType[] =>
  layoutOptions
    .filter((layoutOption) => !layoutOption.isDisabled)
    .map((layoutOption) => layoutOption.viewType);

// A disabled row can still be reached by keyboard, so selection checks the same options the picker renders.
export const isSelectableLayout = (
  layoutOptions: RecordTableWidgetLayoutPickerOption[],
  viewType: RecordTableWidgetLayoutViewType,
): boolean => getSelectableLayoutViewTypes(layoutOptions).includes(viewType);
