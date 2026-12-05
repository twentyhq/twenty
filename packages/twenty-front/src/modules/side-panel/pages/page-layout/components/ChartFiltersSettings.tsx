import { ChartDashboardDateFilterRule } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterRule';
import { useUpdateDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardDateFilter';
import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { SidePanelRecordFiltersDeletedFieldsWarning } from '@/side-panel/components/SidePanelRecordFiltersDeletedFieldsWarning';
import { ChartFiltersSettingsInitializeStateEffect } from '@/side-panel/pages/page-layout/components/ChartFiltersSettingsInitializeStateEffect';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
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
import { getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { isDashboardDateFilterChart } from '@/page-layout/dashboard-filters/utils/isDashboardDateFilterChart';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  FeatureFlagKey,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';
import { InputLabel } from '@/ui/input/components/internal/InputLabel/InputLabel';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { useMemo } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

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

  const isDashboardFiltersEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
  );
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );

  const { updateDraftDashboardDateFilter } =
    useUpdateDraftDashboardDateFilter(pageLayoutId);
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

  const validFieldMetadataIds = useMemo(
    () =>
      new Set(
        objectMetadataItem.fields
          .filter((fieldMetadataItem) => fieldMetadataItem.isActive)
          .map((fieldMetadataItem) => fieldMetadataItem.id),
      ),
    [objectMetadataItem.fields],
  );

  const canConnectDashboardFilter =
    isDashboardFiltersEnabled &&
    isDashboardDateFilterChart(chartWidgetConfiguration.configurationType);
  const dashboardDateFilters = canConnectDashboardFilter
    ? getDraftPageLayoutFilters(pageLayoutDraft).filter(
        ({ input }) => input.type === PageLayoutFilterType.DATE,
      )
    : [];

  const editDashboardFilterBinding = (
    filter: { id: string; label: string },
    fieldMetadataId: string | null,
  ) => {
    updateDraftDashboardDateFilter(filter.id, {
      label: filter.label,
      widgetBindings: {
        [widget.id]: isDefined(fieldMetadataId)
          ? { fieldMetadataId, objectMetadataId: objectMetadataItem.id }
          : null,
      },
    });
  };

  const renderDashboardDateFilterPicker = (recordFilter: RecordFilter) => {
    const field = objectMetadataItem.fields.find(
      ({ id }) => id === recordFilter.fieldMetadataId,
    );

    if (
      !field?.isActive ||
      (field.type !== FieldMetadataType.DATE &&
        field.type !== FieldMetadataType.DATE_TIME) ||
      isDefined(recordFilter.relationTargetFieldMetadataId) ||
      isDefined(recordFilter.subFieldName)
    ) {
      return null;
    }

    return (
      <ChartDashboardDateFilterPicker
        dropdownId={`chart-dashboard-date-filter-${recordFilter.id}`}
        recordFilterId={recordFilter.id}
        fieldLabel={field.label}
        filters={dashboardDateFilters.map(({ input }) => input)}
        onConnect={(filter) => editDashboardFilterBinding(filter, field.id)}
      />
    );
  };

  const renderBoundDateFilters = (hasRecordFilters: boolean) =>
    dashboardDateFilters
      .flatMap(({ input, bindings }) => {
        const binding = bindings.find(
          ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widget.id,
        );
        const field = objectMetadataItem.fields.find(
          ({ id }) => id === binding?.fieldMetadataId,
        );

        return field?.isActive ? [{ input, field }] : [];
      })
      .map(({ input, field }, index) => (
        <ChartDashboardDateFilterRule
          key={input.id}
          widgetId={widget.id}
          objectMetadataId={objectMetadataItem.id}
          field={field}
          filter={input}
          filters={dashboardDateFilters.map(({ input }) => input)}
          isFirstCondition={!hasRecordFilters && index === 0}
          onChangeField={(fieldId) =>
            editDashboardFilterBinding(input, fieldId)
          }
          onConnect={(filter) => {
            if (filter.id !== input.id) {
              editDashboardFilterBinding(input, null);
              editDashboardFilterBinding(filter, field.id);
            }
          }}
          onDisconnect={() => editDashboardFilterBinding(input, null)}
        />
      ));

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
              renderAdditionalRootFilters={
                canConnectDashboardFilter ? renderBoundDateFilters : undefined
              }
              renderRootFilterValueAction={
                canConnectDashboardFilter
                  ? renderDashboardDateFilterPicker
                  : undefined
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
