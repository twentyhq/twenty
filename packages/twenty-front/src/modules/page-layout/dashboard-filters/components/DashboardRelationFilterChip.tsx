import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardRelationFilterRecordPicker } from '@/page-layout/dashboard-filters/components/DashboardRelationFilterRecordPicker';
import { type DashboardFilterChipPlacement } from '@/page-layout/dashboard-filters/types/DashboardFilterChipPlacement';
import { getDashboardFilterValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useComputeRelationFilterDisplayValue } from '@/object-record/record-filter/hooks/useComputeRelationFilterDisplayValue';
import { isNonEmptyString } from '@sniptt/guards';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import {
  isDefined,
  isEmptinessOperand,
  isRecordFilterValueValid,
} from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

type DashboardRelationFilterChipProps = {
  placement: DashboardFilterChipPlacement;
  relationFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'targetObjectMetadataId' | 'defaultValue'
  >;
};

export const DashboardRelationFilterChip = ({
  placement,
  relationFilter,
}: DashboardRelationFilterChipProps) => {
  const { t } = useLingui();
  const objectMetadataItemsByIdMap = useAtomStateValue(
    objectMetadataItemsByIdMapSelector,
  );

  const targetObjectMetadataItem = objectMetadataItemsByIdMap.get(
    relationFilter.targetObjectMetadataId ?? '',
  );
  const targetObjectMetadataItems = useMemo(
    () =>
      isDefined(targetObjectMetadataItem) ? [targetObjectMetadataItem] : [],
    [targetObjectMetadataItem],
  );

  const { defaultValue } = relationFilter;
  const hasValue =
    isDefined(targetObjectMetadataItem) &&
    isDefined(defaultValue) &&
    isRecordFilterValueValid(defaultValue);

  const { displayValue } = useComputeRelationFilterDisplayValue({
    targetObjectMetadataItems,
    value: hasValue ? defaultValue.value : '',
  });

  const filterValue = getDashboardFilterValue(relationFilter);

  const getValueLabel = () => {
    if (!hasValue || isEmptinessOperand(defaultValue.operand)) {
      return '';
    }

    return isNonEmptyString(displayValue) ? displayValue : t`Unknown record`;
  };

  return (
    <DashboardFilterChipDropdown
      placement={placement}
      filter={relationFilter}
      filterValue={filterValue}
      valueLabel={getValueLabel()}
    >
      {isDefined(targetObjectMetadataItem) ? (
        <DashboardRelationFilterRecordPicker
          relationFilter={relationFilter}
          filterValue={filterValue}
          targetObjectMetadataItem={targetObjectMetadataItem}
        />
      ) : undefined}
    </DashboardFilterChipDropdown>
  );
};
