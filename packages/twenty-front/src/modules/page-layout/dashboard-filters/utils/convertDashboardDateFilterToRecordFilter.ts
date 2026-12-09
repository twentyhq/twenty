import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getDashboardDateFilterType } from '@/page-layout/dashboard-filters/utils/getDashboardDateFilterType';
import { isDefined } from 'twenty-shared/utils';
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
    type: getDashboardDateFilterType(defaultValue.value),
  };
};
