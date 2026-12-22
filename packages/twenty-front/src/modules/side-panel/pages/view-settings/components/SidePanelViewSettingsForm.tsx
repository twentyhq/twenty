import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { Key } from 'ts-key-enum';
import { findById, isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import {
  IconCalendar,
  IconCalendarWeek,
  IconLayoutList,
  IconListDetails,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { SIDE_PANEL_FOCUS_ID } from '@/side-panel/constants/SidePanelFocusId';
import { useSidePanelSubPageHistory } from '@/side-panel/hooks/useSidePanelSubPageHistory';
import { SidePanelViewSettingsDropdownRow } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsDropdownRow';
import { SidePanelViewSettingsOptions } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsOptions';
import { SidePanelViewSettingsVisibilityRow } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsVisibilityRow';
import { SidePanelSubPages } from '@/side-panel/types/SidePanelSubPages';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { SidePanelFooter } from '@/ui/layout/side-panel/components/SidePanelFooter';
import { currentFocusIdSelector } from '@/ui/utilities/focus/states/currentFocusIdSelector';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { useGetViewCapabilities } from '@/views/hooks/useGetViewCapabilities';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { ViewKey } from '@/views/types/ViewKey';
import {
  getViewTypeLabel,
  ViewType,
  viewTypeIconMapping,
} from '@/views/types/ViewType';
import { useSaveViewDraft } from '@/views/view-draft/hooks/useSaveViewDraft';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { isViewDraftDirty } from '@/views/view-draft/utils/isViewDraftDirty';
import { viewSettingsPageComponentState } from '@/views/view-settings/states/viewSettingsPageComponentState';
import { ViewCalendarLayout } from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  outline: none;
`;

const StyledContent = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[2]};
`;

export const SidePanelViewSettingsForm = () => {
  const { t } = useLingui();
  const { objectMetadataItem } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const viewSettingsPage = useAtomComponentStateValue(
    viewSettingsPageComponentState,
  );
  const persistedViews = useAtomStateValue(persistedViewsSelector);
  const viewDrafts = useAtomStateValue(viewDraftsState);
  const currentFocusId = useAtomStateValue(currentFocusIdSelector);
  const recordIndexGroupFieldMetadataItem = useAtomComponentStateValue(
    recordIndexGroupFieldMetadataItemComponentState,
  );
  const { navigateToSidePanelSubPage } = useSidePanelSubPageHistory();
  const { getViewCapabilities } = useGetViewCapabilities();
  const { saveViewDraft } = useSaveViewDraft();
  const [isSaving, setIsSaving] = useState(false);

  const persistedView = persistedViews.find(findById(currentView?.id ?? ''));
  const viewDraft = isDefined(currentView)
    ? viewDrafts[currentView.id]
    : undefined;
  const capabilities = isDefined(currentView)
    ? getViewCapabilities(currentView)
    : undefined;
  const isSavedFromPanel = capabilities?.editSurface === 'sidePanel';
  const canSave =
    isSavedFromPanel &&
    !isSaving &&
    isDefined(persistedView) &&
    isDefined(viewDraft) &&
    isViewDraftDirty({ view: persistedView, viewDraft });

  const handleSave = async () => {
    if (!canSave || !isDefined(currentView)) {
      return;
    }

    setIsSaving(true);
    await saveViewDraft(currentView.id);
    setIsSaving(false);
  };

  const containerRef = useHotkeysOnFocusedElement({
    keys: [`${Key.Meta}+${Key.Enter}`, `${Key.Control}+${Key.Enter}`],
    focusId: currentFocusId ?? SIDE_PANEL_FOCUS_ID,
    callback: handleSave,
    dependencies: [currentFocusId, handleSave],
  });

  if (
    !isDefined(currentView) ||
    !isDefined(viewSettingsPage) ||
    !isDefined(capabilities)
  ) {
    return null;
  }

  const isDefaultView = currentView.key === ViewKey.INDEX;
  const isCalendar = currentView.type === ViewType.CALENDAR;
  const visibleFieldsCount = currentView.viewFields.filter(
    ({ isVisible }) => isVisible,
  ).length;

  const displayRows = isDefaultView ? null : (
    <>
      <SidePanelViewSettingsDropdownRow
        rowId="layout"
        contentId="layout"
        viewType={currentView.type}
        icon={<SelectOptionIcon Icon={viewTypeIconMapping(currentView.type)} />}
        label={t`Layout`}
        value={t(getViewTypeLabel(currentView.type))}
      />
      {isCalendar ? (
        <>
          <SidePanelViewSettingsDropdownRow
            rowId="calendar-date-field"
            contentId="calendarFields"
            viewType={currentView.type}
            icon={<IconCalendar />}
            label={t`Date field`}
            value={
              objectMetadataItem.fields.find(
                findById(currentView.calendarFieldMetadataId ?? ''),
              )?.label
            }
          />
          <SidePanelViewSettingsDropdownRow
            rowId="calendar-view"
            contentId="calendarView"
            viewType={currentView.type}
            icon={<IconCalendarWeek />}
            label={t`Calendar view`}
            value={
              currentView.calendarLayout === ViewCalendarLayout.WEEK
                ? t`Week`
                : currentView.calendarLayout === ViewCalendarLayout.DAY
                  ? t`Day`
                  : t`Month`
            }
          />
        </>
      ) : (
        <SidePanelViewSettingsDropdownRow
          rowId="group-by"
          contentId={
            isDefined(recordIndexGroupFieldMetadataItem)
              ? 'recordGroups'
              : 'recordGroupFields'
          }
          viewType={currentView.type}
          icon={<IconLayoutList />}
          label={t`Group by`}
          value={recordIndexGroupFieldMetadataItem?.label ?? t`None`}
        />
      )}
    </>
  );

  return (
    <StyledContainer ref={containerRef} tabIndex={-1}>
      <StyledContent>
        <SidePanelGroup heading={t`Display`}>
          {displayRows}
          <ListItemButton
            startIcon={<IconListDetails />}
            description={t`${visibleFieldsCount} selected`}
            descriptionPlacement="end"
            hasSubmenu
            onClick={() =>
              navigateToSidePanelSubPage(SidePanelSubPages.ViewSettingsFields)
            }
          >
            {t`Fields`}
          </ListItemButton>
        </SidePanelGroup>
        {capabilities.canChangeVisibility && (
          <SidePanelGroup heading={t`Access`}>
            <SidePanelViewSettingsVisibilityRow view={currentView} />
          </SidePanelGroup>
        )}
      </StyledContent>
      <SidePanelFooter
        actions={[
          <SidePanelViewSettingsOptions
            key="options"
            view={currentView}
            changeView={viewSettingsPage.changeView}
          />,
          ...(isSavedFromPanel
            ? [
                <Button
                  key="save-view"
                  size="sm"
                  variant="solid"
                  color="accent"
                  shortcut={['Mod', 'Enter']}
                  disabled={!canSave}
                  loading={isSaving}
                  onClick={handleSave}
                >
                  {t`Save`}
                </Button>,
              ]
            : []),
        ]}
      />
    </StyledContainer>
  );
};
