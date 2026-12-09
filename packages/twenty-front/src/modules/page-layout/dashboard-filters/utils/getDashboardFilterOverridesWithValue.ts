import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const getDashboardFilterOverridesWithValue = ({
  overrides,
  filterId,
  value,
  savedValue,
}: {
  overrides: Partial<Record<string, PageLayoutFilterDefaultValue>>;
  filterId: string;
  value: PageLayoutFilterDefaultValue;
  savedValue: PageLayoutFilterDefaultValue | null | undefined;
}): Partial<Record<string, PageLayoutFilterDefaultValue>> => {
  const isSavedValue =
    value.operand === savedValue?.operand && value.value === savedValue.value;

  return { ...overrides, [filterId]: isSavedValue ? undefined : value };
};
