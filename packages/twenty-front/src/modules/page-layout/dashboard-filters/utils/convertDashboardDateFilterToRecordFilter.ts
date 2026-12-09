import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { instantFilterValueSchema, isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const convertDashboardDateFilterToRecordFilter = ({
  id,
  label,
  bindings,
  defaultValue,
}: Pick<PageLayoutFilter, 'id' | 'label' | 'bindings' | 'defaultValue'>):
  | RecordFilter
  | undefined => {
  const [binding] = bindings;

  if (!isDefined(binding) || !isDefined(defaultValue)) {
    return undefined;
  }

  return {
    id,
    fieldMetadataId: binding.fieldMetadataId,
    label,
    operand: defaultValue.operand,
    value: defaultValue.value,
    displayValue: defaultValue.value,
    // Same rule as the server's default value validation: only an instant boundary is a date-time
    type: instantFilterValueSchema.safeParse(defaultValue.value).success
      ? 'DATE_TIME'
      : 'DATE',
  };
};
