import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';

const NO_SCOPE_FILTER: RecordGqlOperationFilter = {};

export const useRecordIndexScopeFilter = (): RecordGqlOperationFilter =>
  useRecordIndexContextOrUndefined()?.scopeFilter ?? NO_SCOPE_FILTER;
