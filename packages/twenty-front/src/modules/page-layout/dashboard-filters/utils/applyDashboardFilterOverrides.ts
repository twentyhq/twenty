import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';

export const applyDashboardFilterOverrides = ({
  filters,
  overrides,
}: {
  filters: PageLayoutFilter[];
  overrides: Partial<Record<string, PageLayoutFilterDefaultValue>>;
}): PageLayoutFilter[] =>
  filters.map((filter) => ({
    ...filter,
    defaultValue: overrides[filter.id] ?? filter.defaultValue,
  }));
