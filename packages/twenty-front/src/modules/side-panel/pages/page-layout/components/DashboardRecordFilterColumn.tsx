import {
  AdvancedFilterSidePanelRecordFilterColumn,
  type AdvancedFilterSidePanelRecordFilterColumnProps,
} from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterColumn';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { DashboardFilterControls } from '@/side-panel/pages/page-layout/components/DashboardFilterControls';
import { isRecordFilterConnectableToDashboardFilter } from '@/side-panel/pages/page-layout/utils/isRecordFilterConnectableToDashboardFilter';
import { useContext } from 'react';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';

type DashboardRecordFilterColumnProps = Omit<
  AdvancedFilterSidePanelRecordFilterColumnProps,
  'children'
>;

export const DashboardRecordFilterColumn = ({
  recordFilter,
  recordFilterGroup,
  recordFilterIndex,
}: DashboardRecordFilterColumnProps) => {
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
      <DashboardFilterControls
        recordFilterId={recordFilter.id}
        fieldMetadataId={recordFilter.fieldMetadataId}
        operand={recordFilter.operand}
      />
    </AdvancedFilterSidePanelRecordFilterColumn>
  );
};
