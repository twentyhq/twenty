import { isDefined } from 'twenty-shared/utils';
import { type FieldOption } from '../../types/ObjectMetadata';

// SELECT, MULTI_SELECT and RATING store option values such as TIER_1; people know them by their labels
export const formatOptionValues = ({
  rawValue,
  options,
}: {
  rawValue: unknown;
  options: FieldOption[];
}): string | null => {
  const values = Array.isArray(rawValue) ? rawValue : [rawValue];

  if (values.length === 0) {
    return null;
  }
  const labels = values.map(
    (value) => options.find((option) => option.value === value)?.label ?? null,
  );

  return labels.every(isDefined) ? labels.join(', ') : null;
};
