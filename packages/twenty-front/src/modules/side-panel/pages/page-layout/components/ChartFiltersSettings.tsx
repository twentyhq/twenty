import { SidePanelRecordFiltersDeletedFieldsWarning } from '@/side-panel/components/SidePanelRecordFiltersDeletedFieldsWarning';
import { ChartDashboardRecordFilterColumn } from '@/side-panel/pages/page-layout/components/ChartDashboardRecordFilterColumn';
import { ChartDashboardFilterRules } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterRules';
import { ChartFiltersSettingsInitializeStateEffect } from '@/side-panel/pages/page-layout/components/ChartFiltersSettingsInitializeStateEffect';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useChartDashboardFilterRules } from '@/side-panel/pages/page-layout/hooks/useChartDashboardFilterRules';
import { useUpdateCurrentWidgetConfig } from '@/side-panel/pages/page-layout/hooks/useUpdateCurrentWidgetConfig';
import { type ChartWidget } from '@/side-panel/pages/page-layout/types/ChartWidget';
import { type ChartWidgetConfiguration } from '@/side-panel/pages/page-layout/types/ChartWidgetConfiguration';
import { sanitizeChartRecordFilters } from '@/side-panel/pages/page-layout/utils/sanitizeChartRecordFilters';
import { getChartFiltersSettingsInstanceId } from '@/side-panel/pages/page-layout/utils/getChartFiltersSettingsInstanceId';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { AdvancedFilterSidePanelContainer } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelContainer';
import { RecordFilterGroupsComponentInstanceContext } from '@/object-record/record-filter-group/states/context/RecordFilterGroupsComponentInstanceContext';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { RecordFiltersComponentInstanceContext } from '@/object-record/record-filter/states/context/RecordFiltersComponentInstanceContext';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { mapRecordFiltersToPersistedRecordFilters } from '@/object-record/record-filter/utils/mapRecordFiltersToPersistedRecordFilters';
import { InputLabel } from '@/ui/input/components/internal/InputLabel/InputLabel';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useMemo } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const StyledChartFiltersPageContainer = styled.div`
  display: flex;
  flex-direction: column;

  gap: ${themeCssVariables.spacing[2]};

  padding: ${themeCssVariables.spacing[3]};
`;

export type ChartFiltersSettingsProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  widget: ChartWidget;
};

export const ChartFiltersSettings = ({
  objectMetadataItem,
  widget,
}: ChartFiltersSettingsProps) => {
  const { t } = useLingui();
  const { instanceId } = getChartFiltersSettingsInstanceId({
    widgetId: widget.id,
    objectMetadataItemId: objectMetadataItem.id,
  });

  const { pageLayoutId } = usePageLayoutSidePanelTarget();

  const { updateCurrentWidgetConfig } =
    useUpdateCurrentWidgetConfig(pageLayoutId);

  const currentRecordFilters = useAtomComponentStateCallbackState(
    currentRecordFiltersComponentState,
    instanceId,
  );

  const currentRecordFilterGroups = useAtomComponentStateCallbackState(
    currentRecordFilterGroupsComponentState,
    instanceId,
  );

  const store = useStore();
  const chartWidgetConfiguration = widget.configuration;
  const isDashboardFiltersEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
  );

  const { widgetId: editingWidgetId, rules: chartDashboardFilterRules } =
    useChartDashboardFilterRules({
      fieldMetadataItems: objectMetadataItem.fields,
    });

  const validFieldMetadataIds = useMemo(
    () =>
      new Set(
        objectMetadataItem.fields
          .filter((fieldMetadataItem) => fieldMetadataItem.isActive)
          .map((fieldMetadataItem) => fieldMetadataItem.id),
      ),
    [objectMetadataItem.fields],
  );

  const handleFiltersUpdate = () => {
    const existingRecordFilters = store.get(currentRecordFilters);
    const existingRecordFilterGroups = store.get(currentRecordFilterGroups);

    const {
      recordFilters: sanitizedRecordFilters,
      recordFilterGroups: sanitizedRecordFilterGroups,
    } = sanitizeChartRecordFilters({
      chartFilters: {
        recordFilters: mapRecordFiltersToPersistedRecordFilters(
          existingRecordFilters,
        ),
        recordFilterGroups: existingRecordFilterGroups,
      },
      fieldMetadataItems: objectMetadataItem.fields,
    });

    updateCurrentWidgetConfig({
      objectMetadataId: objectMetadataItem.id,
      configToUpdate: {
        filter: {
          recordFilters: sanitizedRecordFilters,
          recordFilterGroups: sanitizedRecordFilterGroups,
        },
      } satisfies Partial<ChartWidgetConfiguration>,
    });
  };

  return (
    <StyledChartFiltersPageContainer>
      <div>
        <InputLabel>{t`Conditions`}</InputLabel>
        <RecordFilterGroupsComponentInstanceContext.Provider
          value={{ instanceId }}
        >
          <RecordFiltersComponentInstanceContext.Provider
            value={{ instanceId }}
          >
            <SidePanelRecordFiltersDeletedFieldsWarning
              validFieldMetadataIds={validFieldMetadataIds}
            />
            <AdvancedFilterSidePanelContainer
              onUpdate={handleFiltersUpdate}
              objectMetadataItem={objectMetadataItem}
              isWorkflowFindRecords={false}
              shouldOfferRecordEntryForEveryRelation={isDashboardFiltersEnabled}
              RootRecordFilterColumn={
                isDashboardFiltersEnabled
                  ? ChartDashboardRecordFilterColumn
                  : undefined
              }
              additionalRootFilters={
                isDashboardFiltersEnabled &&
                isDefined(editingWidgetId) &&
                isNonEmptyArray(chartDashboardFilterRules) ? (
                  <ChartDashboardFilterRules
                    widgetId={editingWidgetId}
                    rules={chartDashboardFilterRules}
                  />
                ) : undefined
              }
            />
            <ChartFiltersSettingsInitializeStateEffect
              initialChartFilters={chartWidgetConfiguration.filter}
            />
          </RecordFiltersComponentInstanceContext.Provider>
        </RecordFilterGroupsComponentInstanceContext.Provider>
      </div>
    </StyledChartFiltersPageContainer>
  );
};
