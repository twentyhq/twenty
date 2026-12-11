import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { getOperandLabelShort } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardFilterChipDropdown } from '@/page-layout/dashboard-filters/components/DashboardFilterChipDropdown';
import { DashboardRelationFilterDropdownContent } from '@/page-layout/dashboard-filters/components/DashboardRelationFilterDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useComputeRelationFilterDisplayValue } from '@/views/hooks/useComputeRelationFilterDisplayValue';
import { useMemo } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isRecordFilterValueValid } from 'twenty-shared/utils';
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
  const objectMetadataItemsByIdMap = useAtomStateValue(
    objectMetadataItemsByIdMapSelector,
  );

  // A cached layout can outlive its target object, whose deletion removes the filter.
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

  if (!isDefined(relationFilter.targetObjectMetadataId)) {
    throw new Error(
      doNotTranslate('A relation filter requires a target object'),
    );
  }

  return (
    <DashboardFilterChipDropdown
      filter={relationFilter}
      labelValue={
        hasValue
          ? `${getOperandLabelShort(defaultValue.operand)} ${displayValue}`
          : ''
      }
      dropdownType="picker"
      contentWidth={GenericDropdownContentWidth.Large}
    >
      {isDefined(targetObjectMetadataItem) && (
        <DashboardRelationFilterDropdownContent
          relationFilter={relationFilter}
          targetObjectMetadataItem={targetObjectMetadataItem}
        />
      )}
    </DashboardFilterChipDropdown>
  );
};
