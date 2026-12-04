import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { DashboardDateFilter } from '@/page-layout/dashboard-filters/components/DashboardDateFilter';
import { DashboardFilterValuesContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterValuesContext';
import { dashboardFilterOverridesFamilyState } from '@/page-layout/dashboard-filters/states/dashboardFilterOverridesFamilyState';
import { usePageLayoutTabWithVisibleWidgetsOrThrow } from '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useMemo } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { LightButton } from 'twenty-ui/components/input';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  type PageFilterValueInput,
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  PageLayoutFilterType,
  WidgetConfigurationType,
} from '~/generated-metadata/graphql';

const StyledBar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
`;

const StyledChips = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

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
  const { t } = useLingui();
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
    const valuesByWidgetId = new Map<string, PageFilterValueInput[]>();

    for (const { filter, value } of dateFiltersWithValues) {
      if (!isDefined(value)) {
        continue;
      }

      for (const { pageLayoutWidgetId } of filter.bindings) {
        const widgetValues = valuesByWidgetId.get(pageLayoutWidgetId) ?? [];

        widgetValues.push({
          pageLayoutFilterId: filter.id,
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
      .filter(
        ({ configuration }) =>
          configuration.configurationType ===
            WidgetConfigurationType.BAR_CHART ||
          configuration.configurationType ===
            WidgetConfigurationType.LINE_CHART ||
          configuration.configurationType === WidgetConfigurationType.PIE_CHART,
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
        <StyledBar aria-label={t`Dashboard filters`} role="group">
          <StyledChips>
            {visibleFilters.map(({ filter, value }) => (
              <DashboardDateFilter
                key={filter.id}
                filter={filter}
                value={value}
                onChange={(value) => updateFilter(filter, value)}
              />
            ))}
          </StyledChips>
          {hasOverrides && (
            <LightButton emphasis="subtle" onClick={() => setOverrides({})}>
              {t`Reset`}
            </LightButton>
          )}
        </StyledBar>
      )}
      {children}
    </DashboardFilterValuesContext.Provider>
  );
};
