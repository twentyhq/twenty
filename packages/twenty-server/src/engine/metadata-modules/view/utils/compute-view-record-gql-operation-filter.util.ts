import { turnViewPresetFilterIntoRecordGqlOperationFilter } from 'twenty-shared/ai';
import {
  type CompositeFieldSubFieldName,
  RecordFilterGroupLogicalOperator,
  type RecordFilterValueDependencies,
  type RecordGqlOperationFilter,
  ViewFilterGroupLogicalOperator,
} from 'twenty-shared/types';
import {
  combineFilters,
  convertViewFilterValueToString,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type ViewFilterGroupDTO } from 'src/engine/metadata-modules/view-filter-group/dtos/view-filter-group.dto';
import { type ViewFilterDTO } from 'src/engine/metadata-modules/view-filter/dtos/view-filter.dto';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import { computeRecordGqlOperationFilterFromFlatMaps } from 'src/engine/utils/compute-record-gql-operation-filter-from-flat-maps.util';

export const computeViewRecordGqlOperationFilter = ({
  viewFilters,
  viewFilterGroups,
  presetFilter,
  flatFieldMetadataMaps,
  flatObjectMetadataMaps,
  filterValueDependencies,
}: {
  viewFilters: Pick<
    ViewFilterDTO,
    | 'id'
    | 'fieldMetadataId'
    | 'operand'
    | 'value'
    | 'viewFilterGroupId'
    | 'positionInViewFilterGroup'
    | 'subFieldName'
    | 'relationTargetFieldMetadataId'
  >[];
  viewFilterGroups: Pick<
    ViewFilterGroupDTO,
    'id' | 'parentViewFilterGroupId' | 'logicalOperator'
  >[];
  presetFilter: ViewDTO['presetFilter'];
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  filterValueDependencies: RecordFilterValueDependencies;
}): RecordGqlOperationFilter =>
  combineFilters([
    computeRecordGqlOperationFilterFromFlatMaps({
      recordFilters: viewFilters.map((viewFilter) => ({
        id: viewFilter.id,
        fieldMetadataId: viewFilter.fieldMetadataId,
        value: convertViewFilterValueToString(viewFilter.value),
        operand: viewFilter.operand,
        recordFilterGroupId: viewFilter.viewFilterGroupId,
        positionInRecordFilterGroup: viewFilter.positionInViewFilterGroup,
        subFieldName: viewFilter.subFieldName as CompositeFieldSubFieldName,
        relationTargetFieldMetadataId:
          viewFilter.relationTargetFieldMetadataId ?? null,
      })),
      recordFilterGroups: viewFilterGroups.map((viewFilterGroup) => ({
        id: viewFilterGroup.id,
        parentRecordFilterGroupId: viewFilterGroup.parentViewFilterGroupId,
        // Same reading as the front end, which shows a NOT group as OR
        logicalOperator:
          viewFilterGroup.logicalOperator === ViewFilterGroupLogicalOperator.AND
            ? RecordFilterGroupLogicalOperator.AND
            : RecordFilterGroupLogicalOperator.OR,
      })),
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      filterValueDependencies,
    }),
    turnViewPresetFilterIntoRecordGqlOperationFilter({
      presetFilter,
      currentWorkspaceMemberId:
        filterValueDependencies.currentWorkspaceMemberId,
    }),
  ]);
