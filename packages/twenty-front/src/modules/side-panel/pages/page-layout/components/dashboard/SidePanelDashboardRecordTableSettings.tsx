import { WidgetViewLayoutSettingsRows } from '@/side-panel/pages/page-layout/components/record-table-settings/WidgetViewLayoutSettingsRows';
import { getWidgetViewLayoutSettingsItemIds } from '@/side-panel/pages/page-layout/utils/getWidgetViewLayoutSettingsItemIds';
import { SidePanelDropdownItem } from '@/side-panel/components/SidePanelDropdownItem';
import { CommandMenuItemNumberInput } from '@/command-menu/components/CommandMenuItemNumberInput';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { useRecordTableWidgetFieldCallbacks } from '@/page-layout/widgets/record-table/hooks/useRecordTableWidgetFieldCallbacks';
import { getRecordTableWidgetLayoutViewType } from '@/page-layout/widgets/record-table/types/RecordTableWidgetLayoutViewType';
import { WidgetComponentInstanceContext } from '@/page-layout/widgets/states/contexts/WidgetComponentInstanceContext';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { RecordTableDataSourceDropdownContent } from '@/side-panel/pages/page-layout/components/record-table-settings/RecordTableDataSourceDropdownContent';
import { RecordTableFieldsDropdownContent } from '@/side-panel/pages/page-layout/components/record-table-settings/RecordTableFieldsDropdownContent';
import { RecordTableLayoutSelectionSection } from '@/side-panel/pages/page-layout/components/record-table-settings/RecordTableLayoutSelectionSection';
import { RecordTableSettingsFilterAndSortRows } from '@/side-panel/pages/page-layout/components/record-table-settings/RecordTableSettingsFilterAndSortRows';
import { WidgetSettingsFooter } from '@/side-panel/pages/page-layout/components/WidgetSettingsFooter';
import { useRecordTableSettingsDescriptions } from '@/side-panel/pages/page-layout/hooks/useRecordTableSettingsDescriptions';
import { useRecordTableWidgetInEditModeView } from '@/side-panel/pages/page-layout/hooks/useRecordTableWidgetInEditModeView';
import { useUpdateCurrentWidgetConfig } from '@/side-panel/pages/page-layout/hooks/useUpdateCurrentWidgetConfig';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  isRecordTableWidgetContentEditingSupported,
  isDefined,
  getRecordTableWidgetIsUIEditable,
} from 'twenty-shared/utils';
import {
  IconArrowBarToDownDashed,
  IconBox,
  IconListDetails,
  IconPencil,
} from 'twenty-ui/icon';
import {
  ViewType,
  WidgetConfigurationType,
} from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledSettingsContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
`;

export const SidePanelDashboardRecordTableSettings = () => {
  const { t } = useLingui();

  const {
    pageLayoutId,
    widgetInEditMode,
    viewId,
    view: widgetView,
  } = useRecordTableWidgetInEditModeView();
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );

  const configuration = widgetInEditMode?.configuration;
  const isRecordTableConfiguration =
    configuration?.configurationType === WidgetConfigurationType.RECORD_TABLE;

  const limit =
    isRecordTableConfiguration &&
    isDefined(configuration) &&
    'recordLimit' in configuration &&
    isDefined(configuration.recordLimit)
      ? (configuration.recordLimit as number)
      : undefined;

  const isUIEditable = getRecordTableWidgetIsUIEditable({
    configuration,
    pageLayoutType: pageLayoutDraft.type,
  });

  const { updateCurrentWidgetConfig } =
    useUpdateCurrentWidgetConfig(pageLayoutId);

  const handleLimitChange = (value: number | null) => {
    const nextLimit =
      !isDefined(value) || value < 1 ? undefined : Math.floor(value);

    updateCurrentWidgetConfig({
      configToUpdate: { recordLimit: nextLimit },
    });
  };

  const handleIsUIEditableChange = (nextIsUIEditable: boolean) => {
    updateCurrentWidgetConfig({
      configToUpdate: {
        isUIEditable: nextIsUIEditable,
      },
    });
  };

  const { handleFieldUpdated, handleFieldCreated } =
    useRecordTableWidgetFieldCallbacks({
      pageLayoutId,
      widgetId: widgetInEditMode?.id ?? '',
      viewId: viewId ?? '',
    });

  const { sourceDescription, fieldsDescription } =
    useRecordTableSettingsDescriptions({
      sourceObjectMetadataId: widgetInEditMode?.objectMetadataId,
      view: widgetView,
    });

  const currentLayoutViewType = getRecordTableWidgetLayoutViewType(
    widgetView?.type,
  );
  const isCalendarLayout = currentLayoutViewType === ViewType.CALENDAR_WIDGET;

  const isWidgetContentEditingSupported =
    isRecordTableWidgetContentEditingSupported(widgetView?.type);

  if (!isDefined(widgetInEditMode)) {
    return null;
  }

  const hasViewId = isDefined(viewId);
  const hasGroupBy = isDefined(widgetView?.mainGroupByFieldMetadataId);

  const selectableItemIds = [
    'record-table-source',
    ...(hasViewId
      ? [
          'record-table-fields',
          'record-table-filter',
          'record-table-sort',
          ...getWidgetViewLayoutSettingsItemIds({
            isCalendarLayout,
            hasGroupBy,
          }),
          ...(!isCalendarLayout && !hasGroupBy ? ['record-table-limit'] : []),
          ...(isWidgetContentEditingSupported
            ? ['record-table-allow-editing']
            : []),
        ]
      : []),
  ];

  return (
    <StyledContainer>
      <WidgetComponentInstanceContext.Provider
        value={{ instanceId: widgetInEditMode.id }}
      >
        <StyledSettingsContainer>
          <SidePanelList selectableItemIds={selectableItemIds}>
            {hasViewId && (
              <RecordTableLayoutSelectionSection
                pageLayoutId={pageLayoutId}
                widgetId={widgetInEditMode.id}
                objectMetadataId={widgetInEditMode.objectMetadataId!}
                currentLayoutViewType={currentLayoutViewType}
              />
            )}
            <SidePanelGroup heading={t`Settings`}>
              <SidePanelDropdownItem
                id="record-table-source"
                Icon={IconBox}
                label={t`Source`}
                description={sourceDescription}
              >
                <RecordTableDataSourceDropdownContent />
              </SidePanelDropdownItem>
              {hasViewId && (
                <>
                  <SidePanelDropdownItem
                    id="record-table-fields"
                    type="panel"
                    Icon={IconListDetails}
                    label={t`Fields`}
                    description={fieldsDescription}
                  >
                    <RecordTableFieldsDropdownContent
                      viewId={viewId}
                      objectMetadataId={widgetInEditMode.objectMetadataId!}
                      onFieldUpdated={handleFieldUpdated}
                      onFieldCreated={handleFieldCreated}
                    />
                  </SidePanelDropdownItem>
                  <RecordTableSettingsFilterAndSortRows view={widgetView} />
                  <WidgetViewLayoutSettingsRows
                    pageLayoutId={pageLayoutId}
                    widgetId={widgetInEditMode.id}
                    objectMetadataId={widgetInEditMode.objectMetadataId!}
                    view={widgetView}
                  />
                  {!isCalendarLayout && !hasGroupBy && (
                    <SelectableListItem itemId="record-table-limit">
                      <CommandMenuItemNumberInput
                        id="record-table-limit"
                        label={t`Limit`}
                        Icon={IconArrowBarToDownDashed}
                        value={isDefined(limit) ? `${limit}` : ''}
                        onChange={handleLimitChange}
                        placeholder={t`No limit`}
                      />
                    </SelectableListItem>
                  )}
                  {isWidgetContentEditingSupported && (
                    <SelectableListItem itemId="record-table-allow-editing">
                      <CommandMenuItemSwitch
                        LeftIcon={IconPencil}
                        text={t`Allow editing`}
                        id="record-table-allow-editing"
                        checked={isUIEditable}
                        onCheckedChange={handleIsUIEditableChange}
                      />
                    </SelectableListItem>
                  )}
                </>
              )}
            </SidePanelGroup>
          </SidePanelList>
        </StyledSettingsContainer>
        <WidgetSettingsFooter pageLayoutId={pageLayoutId} />
      </WidgetComponentInstanceContext.Provider>
    </StyledContainer>
  );
};
