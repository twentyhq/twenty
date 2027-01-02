import { type View } from '@/views/types/View';
import { SidePanelDropdownItem } from '@/side-panel/components/SidePanelDropdownItem';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useRecordTableWidgetLayoutCallbacks } from '@/page-layout/widgets/record-table/hooks/useRecordTableWidgetLayoutCallbacks';
import { getRecordTableWidgetLayoutViewType } from '@/page-layout/widgets/record-table/types/RecordTableWidgetLayoutViewType';
import { RecordTableCalendarFieldDropdownContent } from '@/side-panel/pages/page-layout/components/record-table-settings/RecordTableCalendarFieldDropdownContent';
import { RecordTableCalendarLayoutDropdownContent } from '@/side-panel/pages/page-layout/components/record-table-settings/RecordTableCalendarLayoutDropdownContent';
import { RecordTableGroupByDropdownContent } from '@/side-panel/pages/page-layout/components/record-table-settings/RecordTableGroupByDropdownContent';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  IconCalendar,
  IconCalendarEvent,
  IconEyeOff,
  IconLayoutList,
} from 'twenty-ui/icon';
import { ViewCalendarLayout, ViewType } from '~/generated-metadata/graphql';

type WidgetViewLayoutSettingsRowsProps = {
  pageLayoutId: string;
  widgetId: string;
  objectMetadataId: string;
  view: View | undefined;
};

export const WidgetViewLayoutSettingsRows = ({
  pageLayoutId,
  widgetId,
  objectMetadataId,
  view,
}: WidgetViewLayoutSettingsRowsProps) => {
  const { t } = useLingui();

  const { handleShouldHideEmptyGroupsChange } =
    useRecordTableWidgetLayoutCallbacks({
      pageLayoutId,
      widgetId,
    });

  const mainGroupByFieldMetadataId = view?.mainGroupByFieldMetadataId ?? null;
  const shouldHideEmptyGroups = view?.shouldHideEmptyGroups ?? false;

  const currentLayoutViewType = getRecordTableWidgetLayoutViewType(view?.type);
  const isKanbanLayout = currentLayoutViewType === ViewType.KANBAN_WIDGET;
  const isCalendarLayout = currentLayoutViewType === ViewType.CALENDAR_WIDGET;

  const calendarFieldMetadataId = view?.calendarFieldMetadataId ?? null;

  const currentCalendarLayout =
    view?.calendarLayout ?? ViewCalendarLayout.MONTH;

  const calendarLayoutLabel =
    currentCalendarLayout === ViewCalendarLayout.DAY
      ? t`Day`
      : currentCalendarLayout === ViewCalendarLayout.WEEK
        ? t`Week`
        : t`Month`;

  const { objectMetadataItems } = useObjectMetadataItems();
  const objectMetadataItem = objectMetadataItems.find(
    (objectMetadataItemToFind) =>
      objectMetadataItemToFind.id === objectMetadataId,
  );

  const mainGroupByFieldLabel = isDefined(mainGroupByFieldMetadataId)
    ? (objectMetadataItem?.fields.find(
        (fieldMetadataItem) =>
          fieldMetadataItem.id === mainGroupByFieldMetadataId,
      )?.label ?? t`None`)
    : t`None`;

  const calendarFieldLabel = isDefined(calendarFieldMetadataId)
    ? (objectMetadataItem?.fields.find(
        (fieldMetadataItem) => fieldMetadataItem.id === calendarFieldMetadataId,
      )?.label ?? t`None`)
    : t`None`;

  const hasGroupBy = isDefined(mainGroupByFieldMetadataId);

  return (
    <>
      {isCalendarLayout && (
        <SidePanelDropdownItem
          id="record-table-calendar-field"
          Icon={IconCalendarEvent}
          label={t`Date field`}
          description={calendarFieldLabel}
        >
          <RecordTableCalendarFieldDropdownContent
            pageLayoutId={pageLayoutId}
            widgetId={widgetId}
            objectMetadataId={objectMetadataId}
            currentCalendarFieldMetadataId={calendarFieldMetadataId}
          />
        </SidePanelDropdownItem>
      )}
      {isCalendarLayout && (
        <SidePanelDropdownItem
          id="record-table-calendar-layout"
          Icon={IconCalendar}
          label={t`Calendar view`}
          description={calendarLayoutLabel}
        >
          <RecordTableCalendarLayoutDropdownContent
            pageLayoutId={pageLayoutId}
            widgetId={widgetId}
            currentCalendarLayout={currentCalendarLayout}
          />
        </SidePanelDropdownItem>
      )}
      {!isCalendarLayout && (
        <SidePanelDropdownItem
          id="record-table-group-by"
          Icon={IconLayoutList}
          label={t`Group by`}
          description={mainGroupByFieldLabel}
        >
          <RecordTableGroupByDropdownContent
            pageLayoutId={pageLayoutId}
            widgetId={widgetId}
            objectMetadataId={objectMetadataId}
            currentMainGroupByFieldMetadataId={mainGroupByFieldMetadataId}
            isClearable={!isKanbanLayout}
          />
        </SidePanelDropdownItem>
      )}
      {!isCalendarLayout && hasGroupBy && (
        <SelectableListItem itemId="record-table-hide-empty-groups">
          <CommandMenuItemSwitch
            LeftIcon={IconEyeOff}
            text={t`Hide empty groups`}
            id="record-table-hide-empty-groups"
            checked={shouldHideEmptyGroups}
            onCheckedChange={handleShouldHideEmptyGroupsChange}
          />
        </SelectableListItem>
      )}
    </>
  );
};
