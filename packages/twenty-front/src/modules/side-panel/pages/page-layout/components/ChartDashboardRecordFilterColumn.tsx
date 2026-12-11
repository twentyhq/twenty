import {
  AdvancedFilterSidePanelRecordFilterColumn,
  type AdvancedFilterSidePanelRecordFilterColumnProps,
} from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterColumn';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { ChartDashboardFilterControls } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterControls';
import { isRecordFilterConnectableToDashboardFilter } from '@/side-panel/pages/page-layout/utils/isRecordFilterConnectableToDashboardFilter';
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

  const canConnectDashboardFilter =
    !readonly &&
    recordFilterGroup.logicalOperator ===
      RecordFilterGroupLogicalOperator.AND &&
    isRecordFilterConnectableToDashboardFilter({
      recordFilter,
      fieldMetadataItems: objectMetadataItem.fields,
    });

  if (!canConnectDashboardFilter) {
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
      <ChartDashboardFilterControls
        recordFilterId={recordFilter.id}
        fieldMetadataId={recordFilter.fieldMetadataId}
        operand={recordFilter.operand}
      />
    </AdvancedFilterSidePanelRecordFilterColumn>
  );
};
