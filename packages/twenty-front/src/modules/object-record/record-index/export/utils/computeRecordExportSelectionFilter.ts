import { type ContextStoreTargetedRecordsRule } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const computeRecordExportSelectionFilter = (
  targetedRecordsRule: ContextStoreTargetedRecordsRule,
): RecordGqlOperationFilter => {
  if (targetedRecordsRule.mode === 'exclusion') {
    return isNonEmptyArray(targetedRecordsRule.excludedRecordIds)
      ? { not: { id: { in: targetedRecordsRule.excludedRecordIds } } }
      : {};
  }

  // Nothing selected exports every record of the view
  return isNonEmptyArray(targetedRecordsRule.selectedRecordIds)
    ? { id: { in: targetedRecordsRule.selectedRecordIds } }
    : {};
};
