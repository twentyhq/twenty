import { getOperandSegmentLabel } from '@/object-record/object-filter-dropdown/utils/getOperandSegmentLabel';
import { getViewPresetFilterLabel } from '@/views/utils/getViewPresetFilterLabel';
import { useLingui } from '@lingui/react/macro';
import { ViewFilterOperand, type ViewPresetFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { FilterChip } from 'twenty-ui/components/input';
import { IconFilter } from 'twenty-ui/icon';

type ViewPresetFilterChipProps = {
  presetFilter: `${ViewPresetFilter}`;
};

export const ViewPresetFilterChip = ({
  presetFilter,
}: ViewPresetFilterChipProps) => {
  const { t } = useLingui();

  const { labelKey, labelValue } = getViewPresetFilterLabel(presetFilter);

  const fieldLabel = t(labelKey);

  return (
    <FilterChip.Root aria-label={t`${fieldLabel} filter`}>
      <FilterChip.Property startIcon={<IconFilter />} disabled>
        {fieldLabel}
      </FilterChip.Property>
      {isDefined(labelValue) && (
        <>
          <FilterChip.Operator disabled>
            {getOperandSegmentLabel({ operand: ViewFilterOperand.IS })}
          </FilterChip.Operator>
          <FilterChip.Value disabled>{t(labelValue)}</FilterChip.Value>
        </>
      )}
    </FilterChip.Root>
  );
};
