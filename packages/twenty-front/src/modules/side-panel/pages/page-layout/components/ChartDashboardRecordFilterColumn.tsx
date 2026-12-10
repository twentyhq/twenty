import {
  AdvancedFilterSidePanelRecordFilterColumn,
  type AdvancedFilterSidePanelRecordFilterColumnProps,
} from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterColumn';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { ChartDashboardDateFilterControls } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterControls';
import { useContext } from 'react';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';
import { isDefined, isFieldMetadataDateKind } from 'twenty-shared/utils';

type ChartDashboardRecordFilterColumnProps = Omit<
  AdvancedFilterSidePanelRecordFilterColumnProps,
  'children'
>;

export const ChartDashboardRecordFilterColumn = ({
  recordFilter,
  recordFilterGroup,
  recordFilterIndex,
}: ChartDashboardRecordFilterColumnProps) => {
  const { objectMetadataItem, readonly } = useContext(AdvancedFilterContext);
  const field = objectMetadataItem.fields.find(
    ({ id }) => id === recordFilter.fieldMetadataId,
  );
  const canConnectDashboardDateFilter =
    !readonly &&
    recordFilterGroup.logicalOperator ===
      RecordFilterGroupLogicalOperator.AND &&
    isDefined(field) &&
    field.isActive &&
    isFieldMetadataDateKind(field.type) &&
    !isDefined(recordFilter.relationTargetFieldMetadataId) &&
    !isDefined(recordFilter.subFieldName);

  return (
    <AdvancedFilterSidePanelRecordFilterColumn
      recordFilter={recordFilter}
      recordFilterGroup={recordFilterGroup}
      recordFilterIndex={recordFilterIndex}
    >
      {canConnectDashboardDateFilter ? (
        <ChartDashboardDateFilterControls
          recordFilterId={recordFilter.id}
          fieldMetadataId={recordFilter.fieldMetadataId}
          operand={recordFilter.operand}
        />
      ) : undefined}
    </AdvancedFilterSidePanelRecordFilterColumn>
  );
};
