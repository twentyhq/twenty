import { DashboardFilterOperandSelect } from '@/page-layout/dashboard-filters/components/DashboardFilterOperandSelect';
import { DashboardFilterDropdownHeader } from '@/page-layout/dashboard-filters/components/DashboardFilterDropdownHeader';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { DashboardRelationFilterRecordPicker } from '@/page-layout/dashboard-filters/components/DashboardRelationFilterRecordPicker';
import { DASHBOARD_RELATION_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardRelationFilterOperands';
import { isDefined, isEmptinessOperand } from 'twenty-shared/utils';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardRelationFilterDropdownContentProps = {
  relationFilter: Pick<PageLayoutFilter, 'id' | 'label' | 'defaultValue'>;
  targetObjectMetadataItem:
    | Pick<EnrichedObjectMetadataItem, 'nameSingular' | 'labelPlural'>
    | undefined;
};

export const DashboardRelationFilterDropdownContent = ({
  relationFilter,
  targetObjectMetadataItem,
}: DashboardRelationFilterDropdownContentProps) => {
  const filterValue: PageLayoutFilterDefaultValue =
    relationFilter.defaultValue ?? { operand: ViewFilterOperand.IS, value: '' };

  const isRecordPickerVisible =
    isDefined(targetObjectMetadataItem) &&
    !isEmptinessOperand(filterValue.operand);

  return (
    <>
      <DashboardFilterDropdownHeader label={relationFilter.label} />
      <DashboardFilterOperandSelect
        filterId={relationFilter.id}
        operands={DASHBOARD_RELATION_FILTER_OPERANDS}
        filterValue={filterValue}
      />
      {isRecordPickerVisible && (
        <DashboardRelationFilterRecordPicker
          relationFilter={relationFilter}
          filterValue={filterValue}
          targetObjectMetadataItem={targetObjectMetadataItem}
        />
      )}
    </>
  );
};
