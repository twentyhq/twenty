import {
  AdvancedFilterSidePanelRecordFilterColumn,
  type AdvancedFilterSidePanelRecordFilterColumnProps,
} from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterColumn';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { ChartDashboardDateFilterControls } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterControls';
import { isRecordFilterConnectableToDashboardDateFilter } from '@/side-panel/pages/page-layout/utils/isRecordFilterConnectableToDashboardDateFilter';
import { useContext } from 'react';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';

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

  const canConnectDashboardDateFilter =
    !readonly &&
    recordFilterGroup.logicalOperator ===
      RecordFilterGroupLogicalOperator.AND &&
    isRecordFilterConnectableToDashboardDateFilter({
      recordFilter,
      fieldMetadataItems: objectMetadataItem.fields,
    });

  if (!canConnectDashboardDateFilter) {
    return (
      <AdvancedFilterSidePanelRecordFilterColumn
        recordFilter={recordFilter}
        recordFilterGroup={recordFilterGroup}
        recordFilterIndex={recordFilterIndex}
      />
    );
  }

  return (
    <AdvancedFilterSidePanelRecordFilterColumn
      recordFilter={recordFilter}
      recordFilterGroup={recordFilterGroup}
      recordFilterIndex={recordFilterIndex}
    >
      <ChartDashboardDateFilterControls
        recordFilterId={recordFilter.id}
        fieldMetadataId={recordFilter.fieldMetadataId}
        operand={recordFilter.operand}
      />
    </AdvancedFilterSidePanelRecordFilterColumn>
  );
};
