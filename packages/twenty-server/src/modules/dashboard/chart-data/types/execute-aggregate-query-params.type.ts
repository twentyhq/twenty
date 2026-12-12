import { type RecordGqlOperationFilter } from 'twenty-shared/types';

import { type ExecuteGroupByQueryParams } from 'src/modules/dashboard/chart-data/types/execute-group-by-query-params.type';

export type ExecuteAggregateQueryParams = Pick<
  ExecuteGroupByQueryParams,
  | 'widgetId'
  | 'pageFilterValues'
  | 'configurationType'
  | 'flatObjectMetadata'
  | 'flatFieldMetadataMaps'
  | 'flatObjectMetadataMaps'
  | 'objectIdByNameSingular'
  | 'authContext'
  | 'aggregateFieldMetadataId'
  | 'aggregateOperation'
  | 'filter'
  | 'userTimezone'
> & {
  additionalGqlOperationFilter?: RecordGqlOperationFilter;
};
