import { FormNumberFieldInput } from '@/object-record/record-field/ui/form-types/components/FormNumberFieldInput';
import { useRecordFilterChipInputFocus } from '@/object-record/record-filter/hooks/useRecordFilterChipInputFocus';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { useContext } from 'react';
import { useLingui } from '@lingui/react/macro';
import { DashboardFilterChipPlacementContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterChipPlacementContext';
import { FilterChip } from 'twenty-ui/components/input';
import { isDefined } from 'twenty-shared/utils';

import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { getDashboardFilterValueInputId } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValueInputId';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
} from '~/generated-metadata/graphql';

type DashboardFilterChipValueInputProps = {
  type: 'text' | 'number';
  filter: Pick<PageLayoutFilter, 'id' | 'label'>;
  filterValue: PageLayoutFilterDefaultValue;
};

export const DashboardFilterChipValueInput = ({
  type,
  filter,
  filterValue,
}: DashboardFilterChipValueInputProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const placement = useContext(DashboardFilterChipPlacementContext);
  const valueInputId = getDashboardFilterValueInputId(filter.id, placement);
  const { takeKeyboardFocus, releaseKeyboardFocus, handleKeyDown } =
    useRecordFilterChipInputFocus(valueInputId);

  const handleValueChange = (value: string) => {
    setDashboardFilterValue({
      filterId: filter.id,
      value: { operand: filterValue.operand, value },
    });
  };

  if (placement === 'settings' && type === 'number') {
    return (
      <FormNumberFieldInput
        defaultValue={filterValue.value}
        placeholder={t`Value`}
        onChange={(value) =>
          handleValueChange(isDefined(value) ? String(value) : '')
        }
      />
    );
  }

  if (placement === 'settings') {
    return (
      <SettingsTextInput
        instanceId={valueInputId}
        id={valueInputId}
        value={filterValue.value}
        placeholder={t`Value`}
        aria-label={t`${filter.label} value`}
        onChange={handleValueChange}
      />
    );
  }

  return (
    <FilterChip.Input
      id={valueInputId}
      type={type}
      aria-label={t`${filter.label} value`}
      placeholder={t`Value`}
      value={filterValue.value}
      onValueChange={handleValueChange}
      onKeyDown={handleKeyDown}
      onFocus={takeKeyboardFocus}
      onBlur={releaseKeyboardFocus}
    />
  );
};
