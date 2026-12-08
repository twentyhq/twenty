import { type DashboardDateFilterValue } from '@/page-layout/dashboard-filters/types/DashboardDateFilterValue';
import { type DashboardFilterOverrides } from '@/page-layout/dashboard-filters/types/DashboardFilterOverrides';

export const getDashboardFilterOverridesWithValue = ({
  overrides,
  filterId,
  value,
  defaultValue,
}: {
  overrides: DashboardFilterOverrides;
  filterId: string;
  value: DashboardDateFilterValue | null;
  defaultValue: DashboardDateFilterValue | null;
}): DashboardFilterOverrides => {
  const isDefaultValue =
    value?.operand === defaultValue?.operand &&
    value?.value === defaultValue?.value;

  if (!isDefaultValue) {
    return { ...overrides, [filterId]: value };
  }

  return Object.fromEntries(
    Object.entries(overrides).filter(([id]) => id !== filterId),
  );
};
