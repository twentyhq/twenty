import { type DashboardDateFilter } from '@/page-layout/dashboard-filters/types/DashboardDateFilter';
import { getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

export const getDraftDashboardDateFilters = (
  draft: Pick<DraftPageLayout, 'filters' | 'dateFilterEdits' | 'tabs'>,
): DashboardDateFilter[] =>
  getDraftPageLayoutFilters(draft)
    .filter(({ input }) => input.type === PageLayoutFilterType.DATE)
    .map(({ input, bindings, defaultValue, icon }) => ({
      id: input.id,
      label: input.label,
      icon,
      bindings,
      value: defaultValue,
    }));
