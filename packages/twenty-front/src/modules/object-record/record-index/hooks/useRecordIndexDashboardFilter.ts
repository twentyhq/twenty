import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';

const NO_DASHBOARD_FILTER: RecordGqlOperationFilter = {};

export const useRecordIndexDashboardFilter = (): RecordGqlOperationFilter =>
  useRecordIndexContextOrUndefined()?.dashboardFilter ?? NO_DASHBOARD_FILTER;
