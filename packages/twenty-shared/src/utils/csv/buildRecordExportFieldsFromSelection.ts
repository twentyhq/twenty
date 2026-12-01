import { doNotTranslate } from '@/i18n/do-not-translate';
import { COMPOSITE_FIELD_SUB_FIELD_LABELS } from '@/constants/CompositeFieldSubFieldLabels';
import { TOTAL_COUNT_GQL_FIELD_NAME } from '@/constants/TotalCountGqlFieldName';
import { type AggregateOperations } from '@/types/AggregateOperations';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type RecordGqlOperationFilter } from '@/types/RecordGqlOperationFilter';
import { type RecordGqlOperationOrderBy } from '@/types/RecordGqlOperationOrderBy';
import { type buildRecordExportColumns } from '@/utils/csv/buildRecordExportColumns';
import { computeRecordExportJoinColumnLabel } from '@/utils/csv/computeRecordExportJoinColumnLabel';
import { getRelationAggregateRecordKey } from '@/utils/csv/getRelationAggregateRecordKey';
import { CustomError } from '@/utils/errors/CustomError';
import { isDefined } from '@/utils/validation/isDefined';
import { computeLookupColumnLabel } from '@/utils/views/computeLookupColumnLabel';

type RecordExportField = Parameters<typeof buildRecordExportColumns>[0][number];

export type RecordExportRelationArguments = {
  // Names the argument types when the query is printed
  relationObjectNameSingular: string;
  filter?: RecordGqlOperationFilter;
  orderBy?: RecordGqlOperationOrderBy;
  first?: number;
};

export type RecordExportSelection = {
  fieldName: string;
  selections: RecordExportSelection[];
  // The key the record holds the field under, when it differs from the field name
  responseKey?: string;
  arguments?: RecordExportRelationArguments;
};

export type RecordExportAggregate = {
  aggregateOperation: `${AggregateOperations}`;
  label: string;
  type: FieldMetadataType;
};

// What a selected GraphQL field is, as each side resolves it from its own metadata
export type RecordExportSelectedField =
  | {
      kind: 'joinColumn';
      relationFieldLabel: string;
      morphTargetLabelSingular?: string;
    }
  | {
      kind: 'field';
      name: string;
      label: string;
      type: FieldMetadataType;
      subFieldLabels?: Record<string, string>;
    }
  | {
      kind: 'manyToOneRelation';
      name: string;
      label: string;
      findTargetField: RecordExportSelectedFieldFinder;
    }
  | {
      kind: 'oneToManyRelation';
      name: string;
      label: string;
      findTargetField: RecordExportSelectedFieldFinder;
      findAggregate: (
        aggregateGqlFieldName: string,
      ) => RecordExportAggregate | undefined;
    }
  | { kind: 'unsupported'; label: string };

export type RecordExportSelectedFieldFinder = (
  gqlFieldName: string,
) => RecordExportSelectedField | undefined;

const FIELD_SUB_FIELD_LABELS: Partial<
  Record<FieldMetadataType, Record<string, string>>
> = COMPOSITE_FIELD_SUB_FIELD_LABELS;

const TYPENAME_FIELD_NAME = '__typename';

const isTypenameSelection = ({ fieldName }: RecordExportSelection) =>
  fieldName === TYPENAME_FIELD_NAME;

const getRecordKey = ({
  fieldName,
  responseKey,
}: Pick<RecordExportSelection, 'fieldName' | 'responseKey'>) =>
  responseKey ?? fieldName;

// Aliases can select a field more than once, and each field is still one set of columns
const mergeSelections = (
  selections: RecordExportSelection[],
): RecordExportSelection[] =>
  selections
    .reduce<RecordExportSelection[]>((mergedSelections, selection) => {
      const existingSelection = mergedSelections.find(
        (mergedSelection) =>
          getRecordKey(mergedSelection) === getRecordKey(selection),
      );

      if (!isDefined(existingSelection)) {
        return [...mergedSelections, selection];
      }

      return mergedSelections.map((mergedSelection) =>
        mergedSelection === existingSelection
          ? {
              ...mergedSelection,
              selections: [
                ...mergedSelection.selections,
                ...selection.selections,
              ],
            }
          : mergedSelection,
      );
    }, [])
    .map((mergedSelection) => ({
      ...mergedSelection,
      selections: mergeSelections(mergedSelection.selections),
    }));

const findSelectedFieldOrThrow = ({
  selection,
  findField,
}: {
  selection: Pick<RecordExportSelection, 'fieldName'>;
  findField: RecordExportSelectedFieldFinder;
}): Exclude<RecordExportSelectedField, { kind: 'unsupported' }> => {
  const selectedField = findField(selection.fieldName);

  if (!isDefined(selectedField)) {
    throw new CustomError(
      doNotTranslate(
        `"${selection.fieldName}" is not a field of the exported records`,
      ),
      'RECORD_EXPORT_UNKNOWN_FIELD',
    );
  }

  if (selectedField.kind === 'unsupported') {
    throw new CustomError(
      doNotTranslate(`"${selectedField.label}" cannot be exported yet`),
      'RECORD_EXPORT_UNSUPPORTED_FIELD',
    );
  }

  return selectedField;
};

// The keys of a file, as the API's FileObject type declares them
const FILE_KEYS = ['fileId', 'label', 'extension', 'url'];

const withoutTypename = (selections: RecordExportSelection[]) =>
  selections.filter((selection) => !isTypenameSelection(selection));

const toScalarExportFieldOrThrow = ({
  selection,
  selectedField,
}: {
  selection: RecordExportSelection;
  selectedField: Extract<
    RecordExportSelectedField,
    { kind: 'joinColumn' | 'field' }
  >;
}): RecordExportField => {
  if (selectedField.kind === 'joinColumn') {
    return {
      name: selection.fieldName,
      label: computeRecordExportJoinColumnLabel({
        relationFieldLabel: selectedField.relationFieldLabel,
        morphTargetLabelSingular: selectedField.morphTargetLabelSingular,
      }),
      type: FieldMetadataType.UUID,
    };
  }

  const subSelections = withoutTypename(selection.selections);
  const subFieldNames = subSelections.map(({ fieldName }) => fieldName);
  const isFilesField = selectedField.type === FieldMetadataType.FILES;
  const knownSubFieldNames = new Set(
    isFilesField
      ? FILE_KEYS
      : Object.keys(FIELD_SUB_FIELD_LABELS[selectedField.type] ?? {}),
  );
  const unknownSubFieldName = subFieldNames.find(
    (subFieldName) => !knownSubFieldNames.has(subFieldName),
  );

  if (isDefined(unknownSubFieldName)) {
    throw new CustomError(
      doNotTranslate(
        `"${unknownSubFieldName}" is not a sub-field of "${selectedField.label}"`,
      ),
      'RECORD_EXPORT_UNKNOWN_FIELD',
    );
  }

  // Files are objects the CSV keeps in one cell, with only the keys the query selects
  if (isFilesField) {
    return {
      name: selectedField.name,
      label: selectedField.label,
      type: selectedField.type,
      ...(selection.selections.length > 0 && { selectedKeys: subFieldNames }),
    };
  }

  const subFieldSelectedKeys = Object.fromEntries(
    subSelections.flatMap(({ fieldName, selections }) =>
      selections.length > 0
        ? [
            [
              fieldName,
              withoutTypename(selections).map(
                (keySelection) => keySelection.fieldName,
              ),
            ],
          ]
        : [],
    ),
  );

  return {
    name: selectedField.name,
    label: selectedField.label,
    type: selectedField.type,
    subFieldLabels: selectedField.subFieldLabels,
    ...(subFieldNames.length > 0 && { subFieldNames }),
    ...(Object.keys(subFieldSelectedKeys).length > 0 && {
      subFieldSelectedKeys,
    }),
  };
};

// A related record exports its own fields only, as one column per field
const buildRelatedRecordExportFieldsOrThrow = ({
  relationLabel,
  targetSelections,
  findTargetField,
}: {
  relationLabel: string;
  targetSelections: RecordExportSelection[];
  findTargetField: RecordExportSelectedFieldFinder;
}): RecordExportField[] => {
  if (targetSelections.length === 0) {
    throw new CustomError(
      doNotTranslate(
        `"${relationLabel}" needs at least one field of its related records`,
      ),
      'RECORD_EXPORT_EMPTY_RELATION_SELECTION',
    );
  }

  return targetSelections.map((targetSelection) => {
    const targetField = findSelectedFieldOrThrow({
      selection: targetSelection,
      findField: findTargetField,
    });

    if (
      targetField.kind === 'manyToOneRelation' ||
      targetField.kind === 'oneToManyRelation'
    ) {
      throw new CustomError(
        doNotTranslate(
          `"${relationLabel}" can only export fields of its related records, not their relations`,
        ),
        'RECORD_EXPORT_UNSUPPORTED_FIELD',
      );
    }

    const targetExportField = toScalarExportFieldOrThrow({
      selection: targetSelection,
      selectedField: targetField,
    });

    return {
      ...targetExportField,
      label: computeLookupColumnLabel({
        relationFieldLabel: relationLabel,
        lookupTargetFieldLabel: targetExportField.label,
      }),
    };
  });
};

const buildRelatedRecordListExportFieldsOrThrow = ({
  relationRecordKey,
  relationLabel,
  edgeSelections,
  findTargetField,
}: {
  relationRecordKey: string;
  relationLabel: string;
  edgeSelections: RecordExportSelection[];
  findTargetField: RecordExportSelectedFieldFinder;
}): RecordExportField[] => {
  if (edgeSelections.length === 0) {
    return [];
  }

  const nodeSelections = edgeSelections
    .flatMap(({ selections }) => withoutTypename(selections))
    .flatMap((edgeSelection) => {
      if (edgeSelection.fieldName !== 'node') {
        throw new CustomError(
          doNotTranslate(
            `"${edgeSelection.fieldName}" cannot be exported, only the node of an edge`,
          ),
          'RECORD_EXPORT_UNSUPPORTED_FIELD',
        );
      }

      return withoutTypename(edgeSelection.selections);
    });
  const relatedRecordList = {
    recordKey: relationRecordKey,
    totalCountKey: getRelationAggregateRecordKey({
      relationRecordKey,
      aggregateGqlFieldName: TOTAL_COUNT_GQL_FIELD_NAME,
    }),
  };

  return buildRelatedRecordExportFieldsOrThrow({
    relationLabel,
    targetSelections: nodeSelections,
    findTargetField,
  }).map((listField) => ({ ...listField, relatedRecordList }));
};

// Edges become list columns and every other selected field a summary column
const buildRelatedRecordsExportFieldsOrThrow = ({
  selection,
  selectedField,
}: {
  selection: RecordExportSelection;
  selectedField: Extract<
    RecordExportSelectedField,
    { kind: 'oneToManyRelation' }
  >;
}): RecordExportField[] => {
  const relationRecordKey = getRecordKey(selection);
  const connectionSelections = withoutTypename(selection.selections);
  const edgeSelections = connectionSelections.filter(
    ({ fieldName }) => fieldName === 'edges',
  );
  const aggregateSelections = connectionSelections.filter(
    ({ fieldName }) => fieldName !== 'edges',
  );

  if (connectionSelections.length === 0) {
    throw new CustomError(
      doNotTranslate(
        `"${selectedField.label}" needs its edges or at least one aggregate`,
      ),
      'RECORD_EXPORT_EMPTY_RELATION_SELECTION',
    );
  }

  const listFields = buildRelatedRecordListExportFieldsOrThrow({
    relationRecordKey,
    relationLabel: selectedField.label,
    edgeSelections,
    findTargetField: selectedField.findTargetField,
  });

  const aggregateFields = aggregateSelections.map(({ fieldName }) => {
    const aggregate = selectedField.findAggregate(fieldName);

    if (!isDefined(aggregate)) {
      throw new CustomError(
        doNotTranslate(
          `"${fieldName}" is not an aggregate of "${selectedField.label}"`,
        ),
        'RECORD_EXPORT_UNKNOWN_FIELD',
      );
    }

    return {
      name: getRelationAggregateRecordKey({
        relationRecordKey,
        aggregateGqlFieldName: fieldName,
      }),
      label: computeLookupColumnLabel({
        relationFieldLabel: selectedField.label,
        lookupTargetFieldLabel: aggregate.label,
      }),
      type: aggregate.type,
      aggregateOperation: aggregate.aggregateOperation,
    };
  });

  return [...listFields, ...aggregateFields];
};

// The columns of a record export are the fields its query selects, in selection order
export const buildRecordExportFieldsFromSelection = ({
  selections,
  findField,
}: {
  selections: RecordExportSelection[];
  findField: RecordExportSelectedFieldFinder;
}): RecordExportField[] =>
  withoutTypename(mergeSelections(selections)).flatMap(
    (selection): RecordExportField[] => {
      const selectedField = findSelectedFieldOrThrow({ selection, findField });

      if (selectedField.kind === 'oneToManyRelation') {
        return buildRelatedRecordsExportFieldsOrThrow({
          selection,
          selectedField,
        });
      }

      if (selectedField.kind !== 'manyToOneRelation') {
        return [toScalarExportFieldOrThrow({ selection, selectedField })];
      }

      return buildRelatedRecordExportFieldsOrThrow({
        relationLabel: selectedField.label,
        targetSelections: withoutTypename(selection.selections),
        findTargetField: selectedField.findTargetField,
      }).map((relatedRecordField) => ({
        ...relatedRecordField,
        relationFieldName: getRecordKey(selection),
      }));
    },
  );
