import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const getDashboardFilterOverridesWithValue = ({
  overrides,
  filterId,
  value,
  savedValue,
}: {
  overrides: DashboardFilterOverrides;
  filterId: string;
  value: PageLayoutFilterDefaultValue;
  savedValue: PageLayoutFilterDefaultValue | null | undefined;
}): DashboardFilterOverrides => {
  const isSavedValue =
    value.operand === savedValue?.operand && value.value === savedValue.value;

  return { ...overrides, [filterId]: isSavedValue ? undefined : value };
};
