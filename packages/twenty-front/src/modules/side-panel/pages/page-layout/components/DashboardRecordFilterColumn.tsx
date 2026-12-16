import {
  AdvancedFilterSidePanelRecordFilterColumn,
  type AdvancedFilterSidePanelRecordFilterColumnProps,
} from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterColumn';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { useDashboardFilterKindForBindingField } from '@/page-layout/dashboard-filters/hooks/useDashboardFilterKindForBindingField';
import { getDashboardFilterBindingFieldFromRecordFilter } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFieldFromRecordFilter';
import { DashboardFilterControls } from '@/side-panel/pages/page-layout/components/DashboardFilterControls';
import { useContext } from 'react';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type DashboardRecordFilterColumnProps = Omit<
  AdvancedFilterSidePanelRecordFilterColumnProps,
  'children'
>;

export const DashboardRecordFilterColumn = ({
  recordFilter,
  recordFilterGroup,
  recordFilterIndex,
}: DashboardRecordFilterColumnProps) => {
  const { readonly } = useContext(AdvancedFilterContext);

  const bindingField =
    getDashboardFilterBindingFieldFromRecordFilter(recordFilter);
  const filterKind = useDashboardFilterKindForBindingField(bindingField);

  const canConnectDashboardFilter =
    !readonly &&
    recordFilterGroup.logicalOperator ===
      RecordFilterGroupLogicalOperator.AND &&
    isDefined(filterKind);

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
        bindingField={bindingField}
        operand={recordFilter.operand}
      />
    </AdvancedFilterSidePanelRecordFilterColumn>
  );
};
