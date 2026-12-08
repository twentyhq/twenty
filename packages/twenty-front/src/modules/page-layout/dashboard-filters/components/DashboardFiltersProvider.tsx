import { DashboardFiltersBar } from '@/page-layout/dashboard-filters/components/DashboardFiltersBar';
import { isDashboardDateFilterChart } from '@/page-layout/dashboard-filters/utils/isDashboardDateFilterChart';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { DashboardDateFilter } from '@/page-layout/dashboard-filters/components/DashboardDateFilter';
import { DashboardFilterValuesContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterValuesContext';
import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { usePageLayoutTabWithVisibleWidgetsOrThrow } from '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type ReactNode, useMemo } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  type PageFilterValueInput,
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

type DashboardFiltersProviderProps = {
  children: ReactNode;
  pageLayoutId: string;
  activeTabId: string;
  filters: PageLayoutFilter[];
};

export const DashboardFiltersProvider = ({
  children,
  pageLayoutId,
  activeTabId,
  filters,
}: DashboardFiltersProviderProps) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const activeTab = usePageLayoutTabWithVisibleWidgetsOrThrow(activeTabId);
  const [overrides, setOverrides] = useAtomFamilyState(
    dashboardFilterOverridesFamilyState,
    `${currentWorkspaceMember?.id ?? ''}:${pageLayoutId}`,
  );

  const dateFiltersWithValues = useMemo(
    () =>
      filters
        .filter((filter) => filter.type === PageLayoutFilterType.DATE)
        .toSorted((first, second) => first.position - second.position)
        .map((filter) => ({
          filter,
          value:
            overrides[filter.id] === undefined
              ? (filter.defaultValue ?? null)
              : (overrides[filter.id] ?? null),
        })),
    [filters, overrides],
  );

  const filterValuesByWidgetId = useMemo(() => {
    const valuesByWidgetId = new Map<
      string,
      (PageFilterValueInput & { fieldMetadataId: string })[]
    >();

    for (const { filter, value } of dateFiltersWithValues) {
      if (!isDefined(value)) {
        continue;
      }

      for (const { pageLayoutWidgetId, fieldMetadataId } of filter.bindings) {
        const widgetValues = valuesByWidgetId.get(pageLayoutWidgetId) ?? [];

        widgetValues.push({
          pageLayoutFilterId: filter.id,
          fieldMetadataId,
          operand: value.operand,
          value: value.value,
        });
        valuesByWidgetId.set(pageLayoutWidgetId, widgetValues);
      }
    }

    return valuesByWidgetId;
  }, [dateFiltersWithValues]);

  const supportedWidgetIds = new Set(
    activeTab.widgets
      .filter(({ configuration }) =>
        isDashboardDateFilterChart(configuration.configurationType),
      )
      .map(({ id }) => id),
  );
  const visibleFilters = dateFiltersWithValues.filter(
    ({ filter: { bindings } }) =>
      bindings.some(({ pageLayoutWidgetId }) =>
        supportedWidgetIds.has(pageLayoutWidgetId),
      ),
  );
  const hasOverrides = dateFiltersWithValues.some(
    ({ filter: { id } }) => overrides[id] !== undefined,
  );

  const updateFilter = (
    filter: PageLayoutFilter,
    value: PageLayoutFilterDefaultValue | null,
  ) => {
    setOverrides((previous) => {
      const next = { ...previous };

      if (
        value?.operand === filter.defaultValue?.operand &&
        value?.value === filter.defaultValue?.value
      ) {
        delete next[filter.id];
      } else {
        next[filter.id] = value;
      }

      return next;
    });
  };

  if (!isDefined(currentWorkspaceMember)) {
    return children;
  }

  return (
    <DashboardFilterValuesContext.Provider value={filterValuesByWidgetId}>
      {isNonEmptyArray(visibleFilters) && (
        <DashboardFiltersBar
          onReset={hasOverrides ? () => setOverrides({}) : undefined}
        >
          {visibleFilters.map(({ filter, value }) => (
            <DashboardDateFilter
              key={filter.id}
              filter={filter}
              value={value}
              onChange={(value) => updateFilter(filter, value)}
            />
          ))}
        </DashboardFiltersBar>
      )}
      {children}
    </DashboardFilterValuesContext.Provider>
  );
};
