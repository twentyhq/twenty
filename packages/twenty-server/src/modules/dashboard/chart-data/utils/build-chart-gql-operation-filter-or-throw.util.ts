import {
  type ChartFilter,
  type RecordGqlOperationFilter,
  ViewFilterOperand,
} from 'twenty-shared/types';
import {
  type buildPageFilterRecordFilters,
  combineFilters,
  isDefined,
  isEmptyObject,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { computeRecordGqlOperationFilterFromFlatMaps } from 'src/engine/utils/compute-record-gql-operation-filter-from-flat-maps.util';
import {
  ChartDataException,
  ChartDataExceptionCode,
} from 'src/modules/dashboard/chart-data/exceptions/chart-data.exception';
import { convertChartFilterToGqlOperationFilter } from 'src/modules/dashboard/chart-data/utils/convert-chart-filter-to-gql-operation-filter.util';

const MATCHES_NO_RECORD: RecordGqlOperationFilter = { id: { is: 'NULL' } };

export const buildChartGqlOperationFilterOrThrow = ({
  chartFilter,
  pageFilterRecordFilters,
  flatFieldMetadataMaps,
  flatObjectMetadataMaps,
  userTimezone,
  currentWorkspaceMemberId,
}: {
  chartFilter: ChartFilter | undefined;
  pageFilterRecordFilters: ReturnType<typeof buildPageFilterRecordFilters>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  userTimezone: string;
  currentWorkspaceMemberId?: string;
}) =>
  combineFilters([
    convertChartFilterToGqlOperationFilter({
      filter: chartFilter,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      userTimezone,
      currentWorkspaceMemberId,
    }),
    ...pageFilterRecordFilters.map((recordFilter) => {
      const operationFilter = computeRecordGqlOperationFilterFromFlatMaps({
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        recordFilters: [recordFilter],
        recordFilterGroups: [],
        filterValueDependencies: {
          timeZone: userTimezone,
          currentWorkspaceMemberId,
        },
      });

      // "Me" compiles to nothing for an API key or app caller, which has no member: nobody is "Me".
      const isMeWithoutViewerMember =
        !isDefined(currentWorkspaceMemberId) &&
        jsonRelationFilterValueSchema.safeParse(recordFilter.value).data
          ?.isCurrentWorkspaceMemberSelected;

      if (isEmptyObject(operationFilter) && isMeWithoutViewerMember) {
        return recordFilter.operand === ViewFilterOperand.IS_NOT
          ? {}
          : MATCHES_NO_RECORD;
      }

      if (isEmptyObject(operationFilter)) {
        throw new ChartDataException(
          'Dashboard filter could not be applied',
          ChartDataExceptionCode.INVALID_WIDGET_CONFIGURATION,
        );
      }

      return operationFilter;
    }),
  ]);
