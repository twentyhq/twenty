import {
  isDefined,
  isFieldReferenceFilterOperator,
  isPlainObject,
  parseFieldReferenceFilterValue,
} from 'twenty-shared/utils';

import { isOrderByDirection } from 'src/engine/api/common/common-query-parsers/common-query-order/utils/is-order-by-direction.util';
import {
  type RecordQueryFormulaKind,
  type RecordQueryFormulaMode,
} from 'src/engine/api/common/common-query-runners/metrics/create-record-query-timer.util';
import { includeFieldInFormulaMetricMode } from 'src/engine/api/common/common-query-runners/metrics/include-field-in-formula-metric-mode.util';
import { type CommonBaseQueryRunnerContext } from 'src/engine/api/common/types/common-base-query-runner-context.type';
import { type FindManyQueryArgs } from 'src/engine/api/common/types/common-query-args.type';
import { type OrderByLeaf } from 'src/engine/api/utils/resolve-order-by-leaves.utils';
import { getApiType } from 'src/engine/core-modules/usage/storage/api-request-context.storage';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatFieldMetadataByName } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-flat-field-metadata-by-name.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export const getFindManyFormulaMetricKind = ({
  args,
  orderByLeaves,
  queryRunnerContext,
}: {
  args: Pick<FindManyQueryArgs, 'filter' | 'orderBy'>;
  orderByLeaves: OrderByLeaf[];
  queryRunnerContext: CommonBaseQueryRunnerContext;
}): RecordQueryFormulaKind | undefined => {
  if (
    (queryRunnerContext.nestedOperationDepth ?? 0) !== 0 ||
    !isDefined(getApiType())
  ) {
    return;
  }

  const { flatObjectMetadata, flatObjectMetadataMaps, flatFieldMetadataMaps } =
    queryRunnerContext;
  let filterMode: RecordQueryFormulaMode = 'none';
  const visitFilter = ({
    filter,
    objectMetadata,
    parent,
  }: {
    filter: unknown;
    objectMetadata: FlatObjectMetadata;
    parent?: FlatObjectMetadata;
  }): void => {
    if (!isPlainObject(filter)) {
      return;
    }

    for (const [fieldName, value] of Object.entries(filter)) {
      if (filterMode === 'mixed') {
        return;
      }
      if (fieldName === 'and' || fieldName === 'or' || fieldName === 'not') {
        for (const nested of Array.isArray(value) ? value : [value]) {
          visitFilter({ filter: nested, objectMetadata, parent });
        }
        continue;
      }

      const field = findFlatFieldMetadataByName({
        fieldName,
        flatObjectMetadata: objectMetadata,
        flatFieldMetadataMaps,
      });

      if (isDefined(field?.relationTargetObjectMetadataId)) {
        const target = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: field.relationTargetObjectMetadataId,
          flatEntityMaps: flatObjectMetadataMaps,
        });
        if (isDefined(target)) {
          visitFilter({
            filter: value,
            objectMetadata: target,
            parent: objectMetadata,
          });
        }
        continue;
      }

      filterMode = includeFieldInFormulaMetricMode({
        mode: filterMode,
        formula: field?.formula,
      });
      if (!isPlainObject(value)) {
        continue;
      }

      const [operator] = Object.keys(value);
      if (!isFieldReferenceFilterOperator(operator)) {
        continue;
      }

      const reference = parseFieldReferenceFilterValue(value[operator]);
      if (isDefined(reference)) {
        const referencedField = findFlatFieldMetadataByName({
          fieldName: reference.fieldName,
          flatObjectMetadata:
            reference.relationFieldName && parent ? parent : objectMetadata,
          flatFieldMetadataMaps,
        });
        filterMode = includeFieldInFormulaMetricMode({
          mode: filterMode,
          formula: referencedField?.formula,
        });
      }
    }
  };
  visitFilter({ filter: args.filter, objectMetadata: flatObjectMetadata });

  // The runner adds an id tie-breaker even when the caller supplied no ordering.
  const hasExplicitSort =
    orderByLeaves.length > 1 ||
    args.orderBy?.some((entry) => isOrderByDirection(entry.id));
  let sortMode: RecordQueryFormulaMode = 'none';

  if (hasExplicitSort) {
    for (const leaf of orderByLeaves) {
      const field =
        leaf.kind === 'relation'
          ? leaf.targetFieldMetadata
          : leaf.fieldMetadata;
      sortMode = includeFieldInFormulaMetricMode({
        mode: sortMode,
        formula: field?.formula,
      });
    }
  }

  return `sort_${sortMode}_filter_${filterMode}`;
};
