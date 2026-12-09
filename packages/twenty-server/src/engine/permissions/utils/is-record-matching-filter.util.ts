/* @license Enterprise */

import { isObject } from '@sniptt/guards';
import {
  FieldMetadataType,
  type AndObjectRecordFilter,
  type ArrayFilter,
  type BooleanFilter,
  type CurrencyFilter,
  type DateFilter,
  type FloatFilter,
  type IsFilter,
  type LeafObjectRecordFilter,
  type MultiSelectFilter,
  type NotObjectRecordFilter,
  type OrObjectRecordFilter,
  type RatingFilter,
  type RawJsonFilter,
  type RecordGqlOperationFilter,
  type RichTextFilter,
  type SelectFilter,
  type StringFilter,
  type TSVectorFilter,
  type UUIDFilter,
} from 'twenty-shared/types';
import {
  COMPOSITE_FIELD_SUB_FIELD_MATCHERS_MAP,
  evaluateFieldReferenceFilter,
  isDefined,
  isFieldReferenceFilterOperator,
  isPlainObject,
  parseFieldReferenceFilterValue,
  isEmptyObject,
  isMatchingCompositeFilter,
  isMatchingArrayFilter,
  isMatchingBooleanFilter,
  isMatchingCurrencyFilter,
  isMatchingDateFilter,
  isMatchingFloatFilter,
  isMatchingMultiSelectFilter,
  isMatchingRatingFilter,
  isMatchingRawJsonFilter,
  isMatchingRichTextFilter,
  isMatchingSelectFilter,
  isMatchingStringFilter,
  isMatchingTSVectorFilter,
  isMatchingUUIDFilter,
} from 'twenty-shared/utils';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import {
  type FlatFieldMetadataOptionMapsForOptions,
  resolveFlatFieldMetadataOptions,
} from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const isLeafFilter = (
  filter: RecordGqlOperationFilter,
): filter is LeafObjectRecordFilter => {
  return !isAndFilter(filter) && !isOrFilter(filter) && !isNotFilter(filter);
};

const isAndFilter = (
  filter: RecordGqlOperationFilter,
): filter is AndObjectRecordFilter => 'and' in filter && !!filter.and;

const isImplicitAndFilter = (filter: RecordGqlOperationFilter) =>
  Object.keys(filter).length > 1;

const isOrFilter = (
  filter: RecordGqlOperationFilter,
): filter is OrObjectRecordFilter => 'or' in filter && !!filter.or;

const isNotFilter = (
  filter: RecordGqlOperationFilter,
): filter is NotObjectRecordFilter => 'not' in filter && !!filter.not;

type RecordFilterEvaluationArgs = {
  // oxlint-disable-next-line typescript/no-explicit-any
  record: any;
  filter: RecordGqlOperationFilter;
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMapsForOptions;
  shouldIgnoreSoftDeleteDefaultFilter?: boolean;
};

type RecordFilterEvaluation = boolean | null;

const combineEvaluationsWithAnd = (
  evaluations: RecordFilterEvaluation[],
): RecordFilterEvaluation => {
  if (evaluations.includes(false)) {
    return false;
  }

  return evaluations.includes(null) ? null : true;
};

const combineEvaluationsWithOr = (
  evaluations: RecordFilterEvaluation[],
): RecordFilterEvaluation => {
  if (evaluations.includes(true)) {
    return true;
  }

  return evaluations.includes(null) ? null : false;
};

export const isRecordMatchingFilter = (
  args: RecordFilterEvaluationArgs,
): boolean => evaluateRecordFilter(args) === true;

// null is SQL's unknown: a comparison with a null value, which stays unknown under "not"
const evaluateRecordFilter = ({
  record,
  filter,
  flatObjectMetadata,
  flatFieldMetadataMaps,
  flatFieldMetadataOptionMaps,
  shouldIgnoreSoftDeleteDefaultFilter,
}: RecordFilterEvaluationArgs): RecordFilterEvaluation => {
  if (Object.keys(filter).length === 0 && record.deletedAt === null) {
    return true;
  }

  if (isImplicitAndFilter(filter)) {
    return combineEvaluationsWithAnd(
      Object.entries(filter).map(([filterKey, value]) =>
        evaluateRecordFilter({
          record,
          filter: { [filterKey]: value },
          flatObjectMetadata,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
          shouldIgnoreSoftDeleteDefaultFilter,
        }),
      ),
    );
  }

  if (isAndFilter(filter)) {
    const filterValue = filter.and;

    if (!Array.isArray(filterValue)) {
      throw new Error(
        'Unexpected value for "and" filter : ' + JSON.stringify(filterValue),
      );
    }

    return combineEvaluationsWithAnd(
      filterValue.map((andFilter) =>
        evaluateRecordFilter({
          record,
          filter: andFilter,
          flatObjectMetadata,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
          shouldIgnoreSoftDeleteDefaultFilter,
        }),
      ),
    );
  }

  if (isOrFilter(filter)) {
    const filterValue = filter.or;

    if (Array.isArray(filterValue)) {
      return (
        filterValue.length === 0 ||
        combineEvaluationsWithOr(
          filterValue.map((orFilter) =>
            evaluateRecordFilter({
              record,
              filter: orFilter,
              flatObjectMetadata,
              flatFieldMetadataMaps,
              flatFieldMetadataOptionMaps,
              shouldIgnoreSoftDeleteDefaultFilter,
            }),
          ),
        )
      );
    }

    if (isObject(filterValue)) {
      // The API considers "or" with an object as an "and"
      return evaluateRecordFilter({
        record,
        filter: filterValue,
        flatObjectMetadata,
        flatFieldMetadataMaps,
        flatFieldMetadataOptionMaps,
        shouldIgnoreSoftDeleteDefaultFilter,
      });
    }

    throw new Error('Unexpected value for "or" filter : ' + filterValue);
  }

  if (isNotFilter(filter)) {
    const filterValue = filter.not;

    if (!isDefined(filterValue)) {
      throw new Error('Unexpected value for "not" filter : ' + filterValue);
    }

    if (isEmptyObject(filterValue)) {
      return true;
    }

    const negatedEvaluation = evaluateRecordFilter({
      record,
      filter: filterValue,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      shouldIgnoreSoftDeleteDefaultFilter,
    });

    return negatedEvaluation === null ? null : !negatedEvaluation;
  }

  const shouldTakeDeletedAtIntoAccount =
    shouldIgnoreSoftDeleteDefaultFilter !== true;

  const shouldRejectMatchingBecauseRecordIsSoftDeleted =
    isLeafFilter(filter) &&
    shouldTakeDeletedAtIntoAccount &&
    isDefined(record.deletedAt);

  if (shouldRejectMatchingBecauseRecordIsSoftDeleted) {
    return false;
  }

  const objectFields = getFlatFieldsFromFlatObjectMetadata(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  );

  const evaluateField = ([filterKey, filterValue]: [
    string,
    unknown,
  ]): RecordFilterEvaluation => {
    if (!isDefined(filterValue)) {
      throw new Error(
        'Unexpected value for filter key "' + filterKey + '" : ' + filterValue,
      );
    }

    if (isEmptyObject(filterValue)) {
      return true;
    }

    const objectMetadataField =
      objectFields.find((field) => field.name === filterKey) ??
      objectFields.find(
        (field) =>
          (field.type === FieldMetadataType.RELATION ||
            field.type === FieldMetadataType.MORPH_RELATION) &&
          computeMorphOrRelationFieldJoinColumnName({ name: field.name }) ===
            filterKey,
      );

    if (!isDefined(objectMetadataField)) {
      throw new Error(
        'Field metadata item "' +
          filterKey +
          '" not found for object metadata item ' +
          flatObjectMetadata.nameSingular,
      );
    }

    const subFieldMatchers =
      COMPOSITE_FIELD_SUB_FIELD_MATCHERS_MAP[objectMetadataField.type];

    if (isDefined(subFieldMatchers)) {
      return isMatchingCompositeFilter({
        compositeFilter: filterValue as Record<string, { is?: IsFilter }>,
        compositeValue: record[filterKey],
        subFieldMatchers,
      });
    }

    const recordFieldValue = record[filterKey];

    if (!isDefined(recordFieldValue)) {
      const nullCheck = isObject(filterValue)
        ? (filterValue as { is?: IsFilter }).is
        : undefined;

      return isDefined(nullCheck) ? nullCheck === 'NULL' : null;
    }

    if (isPlainObject(filterValue)) {
      const operator = Object.keys(filterValue).find(
        isFieldReferenceFilterOperator,
      );

      if (isDefined(operator)) {
        const reference = parseFieldReferenceFilterValue(filterValue[operator]);
        const referencedValue =
          isDefined(reference) && !isDefined(reference.relationFieldName)
            ? record[reference.fieldName]
            : undefined;

        return evaluateFieldReferenceFilter({
          value: recordFieldValue,
          referencedValue,
          fieldType: objectMetadataField.type,
          operator,
        });
      }
    }

    switch (objectMetadataField.type) {
      case FieldMetadataType.RATING:
        return isMatchingRatingFilter({
          ratingFilter: filterValue as RatingFilter,
          value: recordFieldValue,
          options: resolveFlatFieldMetadataOptions({
            flatFieldMetadata: objectMetadataField,
            flatFieldMetadataOptionMaps,
          }),
        });
      case FieldMetadataType.TEXT: {
        return isMatchingStringFilter({
          stringFilter: filterValue as StringFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.RICH_TEXT: {
        return isMatchingRichTextFilter({
          richTextFilter: filterValue as RichTextFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.SELECT:
        return isMatchingSelectFilter({
          selectFilter: filterValue as SelectFilter,
          value: recordFieldValue,
          options: resolveFlatFieldMetadataOptions({
            flatFieldMetadata: objectMetadataField,
            flatFieldMetadataOptionMaps,
          }),
        });
      case FieldMetadataType.MULTI_SELECT:
        return isMatchingMultiSelectFilter({
          multiSelectFilter: filterValue as MultiSelectFilter,
          value: recordFieldValue,
        });
      case FieldMetadataType.ARRAY: {
        return isMatchingArrayFilter({
          arrayFilter: filterValue as ArrayFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.RAW_JSON: {
        return isMatchingRawJsonFilter({
          rawJsonFilter: filterValue as RawJsonFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.DATE:
      case FieldMetadataType.DATE_TIME: {
        return isMatchingDateFilter({
          dateFilter: filterValue as DateFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.NUMBER:
      case FieldMetadataType.NUMERIC: {
        return isMatchingFloatFilter({
          floatFilter: filterValue as FloatFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.UUID: {
        return isMatchingUUIDFilter({
          uuidFilter: filterValue as UUIDFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.BOOLEAN: {
        return isMatchingBooleanFilter({
          booleanFilter: filterValue as BooleanFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.CURRENCY: {
        return isMatchingCurrencyFilter({
          currencyFilter: filterValue as CurrencyFilter,
          value: recordFieldValue,
        });
      }
      case FieldMetadataType.RELATION:
      case FieldMetadataType.MORPH_RELATION: {
        const isJoinColumn =
          computeMorphOrRelationFieldJoinColumnName({
            name: objectMetadataField.name,
          }) === filterKey;

        if (isJoinColumn) {
          return isMatchingUUIDFilter({
            uuidFilter: filterValue as UUIDFilter,
            value: recordFieldValue,
          });
        }

        return isMatchingUUIDFilter({
          uuidFilter: filterValue as UUIDFilter,
          value: recordFieldValue.id ?? null,
        });
      }
      case FieldMetadataType.TS_VECTOR: {
        return isMatchingTSVectorFilter({
          tsVectorFilter: filterValue as TSVectorFilter,
          value: recordFieldValue,
        });
      }
      default: {
        throw new Error(
          `Not implemented yet for field type "${objectMetadataField.type}"`,
        );
      }
    }
  };

  return combineEvaluationsWithAnd(Object.entries(filter).map(evaluateField));
};
