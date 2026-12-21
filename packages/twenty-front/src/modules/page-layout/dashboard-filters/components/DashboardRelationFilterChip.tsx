import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardRelationFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardRelationFilterDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useComputeRelationFilterDisplayValue } from '@/views/hooks/useComputeRelationFilterDisplayValue';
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
  relationFilter: Pick<
    PageLayoutFilter,
    'id' | 'type' | 'label' | 'icon' | 'targetObjectMetadataId' | 'defaultValue'
  >;
};

export const DashboardRelationFilterChip = ({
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

  const getLabelValue = () => {
    if (!hasValue) {
      return '';
    }

    const operandLabel = getOperandLabelShort(defaultValue.operand);

    if (isEmptinessOperand(defaultValue.operand)) {
      return operandLabel;
    }

    return `${operandLabel} ${isNonEmptyString(displayValue) ? displayValue : t`Unknown record`}`;
  };

  return (
    <DashboardFilterChipDropdown
      filter={relationFilter}
      labelValue={getLabelValue()}
      dropdownType="picker"
      contentWidth={GenericDropdownContentWidth.ExtraLarge}
    >
      <DashboardRelationFilterDropdownContent
        relationFilter={relationFilter}
        targetObjectMetadataItem={targetObjectMetadataItem}
      />
    </DashboardFilterChipDropdown>
  );
};
