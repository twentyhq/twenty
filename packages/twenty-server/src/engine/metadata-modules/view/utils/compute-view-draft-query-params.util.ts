import { turnViewPresetFilterIntoRecordGqlOperationFilter } from 'twenty-shared/ai';
import {
  RecordFilterGroupLogicalOperator,
  type RecordFilterValueDependencies,
  type RecordGqlOperationFilter,
  ViewFilterGroupLogicalOperator,
} from 'twenty-shared/types';
import {
  combineFilters,
  convertViewFilterValueToString,
  isDefined,
  type RecordFilter,
  type RecordFilterGroup,
} from 'twenty-shared/utils';

import { type ObjectRecordOrderBy } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type ViewDraft } from 'src/engine/metadata-modules/view/types/view-draft.type';
import { computeViewSortsOrderBy } from 'src/engine/metadata-modules/view/utils/compute-view-sorts-order-by.util';
import { computeRecordGqlOperationFilterFromFlatMaps } from 'src/engine/utils/compute-record-gql-operation-filter-from-flat-maps.util';

export const computeViewDraftQueryParams = ({
  viewDraft: { viewFilters, viewFilterGroups, viewSorts, presetFilter },
  flatObjectMetadata,
  flatFieldMetadataMaps,
  flatObjectMetadataMaps,
  filterValueDependencies,
}: {
  viewDraft: ViewDraft;
  flatObjectMetadata: Pick<FlatObjectMetadata, 'fieldIds' | 'isRemote'>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  filterValueDependencies: RecordFilterValueDependencies;
}): { filter: RecordGqlOperationFilter; orderBy: ObjectRecordOrderBy } => {
  const recordFilters: RecordFilter[] = (viewFilters ?? [])
    .filter((viewFilter) =>
      isDefined(
        findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: viewFilter.fieldMetadataId,
          flatEntityMaps: flatFieldMetadataMaps,
        }),
      ),
    )
    .map(
      (viewFilter) =>
        ({
          id: viewFilter.id,
          fieldMetadataId: viewFilter.fieldMetadataId,
          value: convertViewFilterValueToString(viewFilter.value ?? ''),
          recordFilterGroupId: viewFilter.viewFilterGroupId,
          operand: viewFilter.operand,
          subFieldName: viewFilter.subFieldName,
          relationTargetFieldMetadataId:
            viewFilter.relationTargetFieldMetadataId ?? null,
        }) as RecordFilter,
    );

  const recordFilterGroups: RecordFilterGroup[] = (viewFilterGroups ?? []).map(
    (viewFilterGroup) => ({
      id: viewFilterGroup.id,
      parentRecordFilterGroupId: viewFilterGroup.parentViewFilterGroupId,
      logicalOperator:
        viewFilterGroup.logicalOperator === ViewFilterGroupLogicalOperator.OR
          ? RecordFilterGroupLogicalOperator.OR
          : RecordFilterGroupLogicalOperator.AND,
    }),
  );

  return {
    filter: combineFilters([
      computeRecordGqlOperationFilterFromFlatMaps({
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        recordFilters,
        recordFilterGroups,
        filterValueDependencies,
      }),
      turnViewPresetFilterIntoRecordGqlOperationFilter({
        presetFilter,
        currentWorkspaceMemberId:
          filterValueDependencies.currentWorkspaceMemberId,
      }),
    ]),
    orderBy: computeViewSortsOrderBy({
      viewSorts: viewSorts ?? [],
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
  };
};
