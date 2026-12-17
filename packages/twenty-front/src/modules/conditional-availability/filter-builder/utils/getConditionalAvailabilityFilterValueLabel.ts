import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';

export const getConditionalAvailabilityFilterValueLabel = ({
  options,
  value,
  unknownValueLabel,
}: {
  options: ConditionalAvailabilityFilterField['options'];
  value: string;
  unknownValueLabel?: string | null;
}): string =>
  options.find((option) => option.value === value)?.label ??
  unknownValueLabel ??
  value;
