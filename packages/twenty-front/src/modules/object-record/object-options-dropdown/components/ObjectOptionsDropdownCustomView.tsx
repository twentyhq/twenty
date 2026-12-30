import { ListItemButton } from 'twenty-ui/components/navigation';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { ObjectOptionsDropdownMenuViewName } from '@/object-record/object-options-dropdown/components/ObjectOptionsDropdownMenuViewName';
import { useObjectOptionsDropdown } from '@/object-record/object-options-dropdown/hooks/useObjectOptionsDropdown';
import { useObjectOptionsForBoard } from '@/object-record/object-options-dropdown/hooks/useObjectOptionsForBoard';
import { recordIndexCalendarFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexCalendarFieldMetadataIdComponentState';
import { recordIndexCalendarLayoutComponentState } from '@/object-record/record-index/states/recordIndexCalendarLayoutComponentState';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { SelectableList } from '@/ui/layout/selectable-list/components/SelectableList';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { selectedItemIdComponentState } from '@/ui/layout/selectable-list/states/selectedItemIdComponentState';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { useCanShareView } from '@/views/sharing/hooks/useCanShareView';
import { useOpenShareViewSidePanel } from '@/views/sharing/hooks/useOpenShareViewSidePanel';
import { ViewKey } from '@/views/types/ViewKey';
import {
  ViewType,
  getViewTypeLabel,
  viewTypeIconMapping,
} from '@/views/types/ViewType';
import { useDestroyViewFromCurrentState } from '@/views/view-picker/hooks/useDestroyViewFromCurrentState';
import { viewPickerReferenceViewIdComponentState } from '@/views/view-picker/states/viewPickerReferenceViewIdComponentState';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  IconCalendar,
  IconCalendarWeek,
  IconLayoutList,
  IconListDetails,
  IconShare,
  IconTrash,
} from 'twenty-ui/icon';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { ViewCalendarLayout } from '~/generated-metadata/graphql';

interface ObjectOptionsDropdownCustomViewProps {
  onBackToDefault?: () => void;
}

export const ObjectOptionsDropdownCustomView = ({
  onBackToDefault,
}: ObjectOptionsDropdownCustomViewProps) => {
  const { t } = useLingui();
  const {
    recordIndexId,
    objectMetadataItem,
    onContentChange,
    closeDropdown,
    dropdownId,
  } = useObjectOptionsDropdown();

  const { currentView } = useGetCurrentViewOnly();
  const canShareView = useCanShareView(currentView);
  const { openShareViewSidePanel } = useOpenShareViewSidePanel();

  const customViewData = currentView
    ? {
        ...currentView,
        key: null,
        name: currentView.name || t`Custom View`,
      }
    : null;

  const recordIndexGroupFieldMetadataItem = useAtomComponentStateValue(
    recordIndexGroupFieldMetadataItemComponentState,
  );
  const recordIndexCalendarFieldMetadataId = useAtomComponentStateValue(
    recordIndexCalendarFieldMetadataIdComponentState,
  );

  const calendarFieldMetadata = recordIndexCalendarFieldMetadataId
    ? objectMetadataItem.fields.find(
        (field) => field.id === recordIndexCalendarFieldMetadataId,
      )
    : undefined;

  const viewsOnCurrentObject = useAtomFamilySelectorValue(
    viewsFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );

  const isDefaultView = currentView?.key === ViewKey.INDEX;
  const isLastView = viewsOnCurrentObject.length <= 1;

  const recordIndexCalendarLayout = useAtomComponentStateValue(
    recordIndexCalendarLayoutComponentState,
  );

  const { visibleBoardFields } = useObjectOptionsForBoard({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordBoardId: recordIndexId,
    viewBarId: recordIndexId,
  });

  const visibleFieldsCount = visibleBoardFields.length;

  const { destroyViewFromCurrentState } = useDestroyViewFromCurrentState();
  const setViewPickerReferenceViewId = useSetAtomComponentState(
    viewPickerReferenceViewIdComponentState,
    recordIndexId,
  );

  const handleDelete = () => {
    if (!customViewData?.id) {
      return;
    }
    setViewPickerReferenceViewId(customViewData?.id);
    destroyViewFromCurrentState();
    closeDropdown();
    onBackToDefault?.();
  };

  const handleShare = () => {
    if (!isDefined(currentView)) {
      return;
    }
    openShareViewSidePanel(currentView.id);
    closeDropdown();
  };

  const selectableItemIdArray = [
    doNotTranslate('Layout'),
    doNotTranslate('Visibility'),
    doNotTranslate('Fields'),
    ...(customViewData?.type === ViewType.CALENDAR
      ? ['CalendarDateField', 'CalendarView']
      : []),
    ...(customViewData?.type !== ViewType.CALENDAR
      ? [doNotTranslate('Group')]
      : []),
    doNotTranslate('Delete view'),
  ];

  const selectedItemId = useAtomComponentStateValue(
    selectedItemIdComponentState,
    dropdownId,
  );

  if (!customViewData) {
    return null;
  }

  return (
    <LegacyDropdownContent widthInPixels={GenericDropdownContentWidth.Large}>
      <ObjectOptionsDropdownMenuViewName currentView={customViewData} />
      <DropdownMenuSeparator />
      <SelectableList
        selectableListInstanceId={dropdownId}
        focusId={dropdownId}
        selectableItemIdArray={selectableItemIdArray}
      >
        <DropdownMenuItemsContainer scrollable={false}>
          <SelectableListItem
            itemId="Layout"
            onEnter={() => onContentChange('layout')}
          >
            <ListItemButton
              focused={selectedItemId === 'Layout'}
              onClick={() => onContentChange('layout')}
              startIcon={
                <SelectOptionIcon
                  Icon={viewTypeIconMapping(
                    customViewData?.type ?? ViewType.TABLE,
                  )}
                />
              }
              description={t(getViewTypeLabel(customViewData.type))}
              descriptionPlacement="end"
              hasSubmenu
            >{t`Layout`}</ListItemButton>
          </SelectableListItem>
          {canShareView ? (
            <SelectableListItem itemId="Visibility" onEnter={handleShare}>
              <ListItemButton
                focused={selectedItemId === 'Visibility'}
                onClick={handleShare}
                startIcon={<IconShare />}
                description={
                  customViewData.isPrivate ? t`Restricted` : t`Everyone`
                }
                descriptionPlacement="end"
                hasSubmenu
              >{t`Share`}</ListItemButton>
            </SelectableListItem>
          ) : (
            <SelectableListItem
              itemId="Visibility"
              onEnter={() => onContentChange('visibility')}
            >
              <ListItemButton
                focused={selectedItemId === 'Visibility'}
                onClick={() => onContentChange('visibility')}
                startIcon={<IconShare />}
                description={
                  customViewData?.isPrivate ? t`Unlisted` : t`Workspace`
                }
                descriptionPlacement="end"
                hasSubmenu
              >{t`Visibility`}</ListItemButton>
            </SelectableListItem>
          )}
        </DropdownMenuItemsContainer>
        <DropdownMenuSeparator />
        <DropdownMenuItemsContainer scrollable={false}>
          {customViewData?.type === ViewType.CALENDAR && (
            <>
              <div id="calendar-date-field-picker-menu-item">
                <SelectableListItem
                  itemId="CalendarDateField"
                  onEnter={
                    isDefaultView
                      ? undefined
                      : () => onContentChange('calendarFields')
                  }
                >
                  <ListItemButton
                    focused={selectedItemId === 'CalendarDateField'}
                    onClick={() => onContentChange('calendarFields')}
                    startIcon={<IconCalendar />}
                    description={
                      isDefaultView
                        ? t`Not available on Default View`
                        : calendarFieldMetadata?.label
                    }
                    descriptionPlacement="end"
                    hasSubmenu
                    disabled={isDefaultView}
                  >{t`Date field`}</ListItemButton>
                </SelectableListItem>
              </div>
              <SelectableListItem
                itemId="CalendarView"
                onEnter={() => onContentChange('calendarView')}
              >
                <ListItemButton
                  focused={selectedItemId === 'CalendarView'}
                  onClick={() => onContentChange('calendarView')}
                  startIcon={<IconCalendarWeek />}
                  description={
                    recordIndexCalendarLayout === ViewCalendarLayout.MONTH
                      ? t`Month`
                      : recordIndexCalendarLayout === ViewCalendarLayout.WEEK
                        ? t`Week`
                        : t`Day`
                  }
                  descriptionPlacement="end"
                >{t`Calendar view`}</ListItemButton>
              </SelectableListItem>
            </>
          )}
          <SelectableListItem
            itemId="Fields"
            onEnter={() => onContentChange('fields')}
          >
            <ListItemButton
              focused={selectedItemId === 'Fields'}
              onClick={() => onContentChange('fields')}
              startIcon={<IconListDetails />}
              description={t`${visibleFieldsCount} selected`}
              descriptionPlacement="end"
              hasSubmenu
            >{t`Fields`}</ListItemButton>
          </SelectableListItem>
          {customViewData?.type !== ViewType.CALENDAR && (
            <Tooltip
              content={t`Not available on Default View`}
              side="bottom"
              delay={TooltipDelay.mediumDelay}
              disabled={!isDefaultView}
            >
              <div id="group-by-menu-item">
                <SelectableListItem
                  itemId="Group"
                  onEnter={
                    isDefaultView
                      ? undefined
                      : () =>
                          isDefined(recordIndexGroupFieldMetadataItem)
                            ? onContentChange('recordGroups')
                            : onContentChange('recordGroupFields')
                  }
                >
                  <ListItemButton
                    focused={selectedItemId === 'Group'}
                    onClick={() =>
                      isDefined(recordIndexGroupFieldMetadataItem)
                        ? onContentChange('recordGroups')
                        : onContentChange('recordGroupFields')
                    }
                    startIcon={<IconLayoutList />}
                    description={
                      isDefaultView
                        ? t`Not available on Default View`
                        : recordIndexGroupFieldMetadataItem?.label
                    }
                    descriptionPlacement="end"
                    hasSubmenu
                    disabled={isDefaultView}
                  >{t`Group`}</ListItemButton>
                </SelectableListItem>
              </div>
            </Tooltip>
          )}
        </DropdownMenuItemsContainer>
        <DropdownMenuSeparator />
        <DropdownMenuItemsContainer scrollable={false}>
          <Tooltip
            delay={TooltipDelay.mediumDelay}
            content={
              isDefaultView
                ? t`Not available on Default View`
                : t`Cannot delete the only view`
            }
            side="bottom"
            disabled={!(isDefaultView || isLastView)}
          >
            <div id="delete-view-menu-item">
              <SelectableListItem
                itemId="Delete view"
                onEnter={isDefaultView || isLastView ? undefined : handleDelete}
              >
                <ListItemButton
                  focused={selectedItemId === 'Delete view'}
                  onClick={() => handleDelete()}
                  startIcon={<IconTrash />}
                  disabled={isDefaultView || isLastView}
                  color="danger"
                >{t`Delete view`}</ListItemButton>
              </SelectableListItem>
            </div>
          </Tooltip>
        </DropdownMenuItemsContainer>
      </SelectableList>
    </LegacyDropdownContent>
  );
};
