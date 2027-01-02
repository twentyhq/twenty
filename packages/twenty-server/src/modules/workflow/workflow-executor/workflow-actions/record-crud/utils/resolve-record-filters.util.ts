import { type RecordFilter } from 'twenty-shared/utils';

import { resolveFilterValueAndOperand } from 'src/modules/workflow/workflow-executor/utils/resolve-filter-value-and-operand.util';
import { type WorkflowFindRecordsAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

type UnresolvedRecordFilters = NonNullable<
  WorkflowFindRecordsAction['settings']['input']['filter']
>['recordFilters'];

export const resolveRecordFilters = ({
  unresolvedRecordFilters,
  context,
}: {
  unresolvedRecordFilters: UnresolvedRecordFilters;
  context: Record<string, unknown>;
}): RecordFilter[] | undefined =>
  unresolvedRecordFilters?.map((recordFilter) => {
    const { value, operand } = resolveFilterValueAndOperand({
      value: recordFilter.value,
      operand: recordFilter.operand,
      context,
    });

    return { ...recordFilter, value, operand } as RecordFilter;
  });
