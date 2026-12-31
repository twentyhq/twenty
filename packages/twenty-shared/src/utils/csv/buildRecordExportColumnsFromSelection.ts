import { doNotTranslate } from '@/i18n/do-not-translate';
import { type AggregateOperations } from '@/types/AggregateOperations';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type RecordExportColumn } from '@/types/RecordExportColumn';
import { type RecordGqlOperationFilter } from '@/types/RecordGqlOperationFilter';
import { type RecordGqlOperationOrderBy } from '@/types/RecordGqlOperationOrderBy';
import {
  buildRecordExportFieldColumns,
  getRecordExportSubFieldLabels,
  RECORD_EXPORT_ID_COLUMN,
} from '@/utils/csv/buildRecordExportColumns';
import { computeRecordExportJoinColumnLabel } from '@/utils/csv/computeRecordExportJoinColumnLabel';
import { CustomError } from '@/utils/errors/CustomError';
import { isDefined } from '@/utils/validation/isDefined';
import { computeLookupColumnLabel } from '@/utils/views/computeLookupColumnLabel';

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

// What a selected GraphQL field is, resolved from the workspace metadata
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
    }
  | {
      kind: 'manyToOneRelation';
      label: string;
      findTargetField: RecordExportSelectedFieldFinder;
    }
  | {
      kind: 'oneToManyRelation';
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

export const getRecordExportSelectionKey = ({
  fieldName,
  responseKey,
}: Pick<RecordExportSelection, 'fieldName' | 'responseKey'>) =>
  responseKey ?? fieldName;

// A field selected more than once is one selection, where it first appears, with every sub-selection
export const mergeRecordExportSelections = (
  selections: RecordExportSelection[],
): RecordExportSelection[] =>
  selections
    .reduce<RecordExportSelection[]>((mergedSelections, selection) => {
      const existingSelection = mergedSelections.find(
        (mergedSelection) =>
          getRecordExportSelectionKey(mergedSelection) ===
          getRecordExportSelectionKey(selection),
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
      selections: mergeRecordExportSelections(mergedSelection.selections),
    }));

const withoutTypename = (selections: RecordExportSelection[]) =>
  selections.filter(({ fieldName }) => fieldName !== '__typename');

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

const SELECTABLE_PROPERTY_NAMES_BY_WHOLE_VALUE_FIELD_TYPE: Partial<
  Record<FieldMetadataType, string[]>
> = {
  [FieldMetadataType.FILES]: ['fileId', 'label', 'extension', 'url'],
  [FieldMetadataType.ICON]: [
    'iconName',
    'iconColor',
    'emoji',
    'backgroundColor',
    'files',
  ],
};

// Only composite fields split into sub-field columns; any other field is exported whole, as findMany returns it
const buildScalarColumnsOrThrow = ({
  selection,
  selectedField,
}: {
  selection: RecordExportSelection;
  selectedField: Extract<
    RecordExportSelectedField,
    { kind: 'joinColumn' | 'field' }
  >;
}): RecordExportColumn[] => {
  if (selectedField.kind === 'joinColumn') {
    return [
      {
        fieldName: selection.fieldName,
        label: computeRecordExportJoinColumnLabel(selectedField),
        type: FieldMetadataType.UUID,
      },
    ];
  }

  const subFieldLabels = getRecordExportSubFieldLabels(selectedField.type);
  const knownSubFieldNames = new Set(
    SELECTABLE_PROPERTY_NAMES_BY_WHOLE_VALUE_FIELD_TYPE[selectedField.type] ??
      Object.keys(subFieldLabels ?? {}),
  );
  const subFieldNames = [
    ...new Set(
      withoutTypename(selection.selections).map(({ fieldName }) => fieldName),
    ),
  ];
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

  if (!isDefined(subFieldLabels)) {
    return buildRecordExportFieldColumns(selectedField);
  }

  return buildRecordExportFieldColumns({
    ...selectedField,
    ...(subFieldNames.length > 0 && { subFieldNames }),
  });
};

// A related record exports its own fields only, never their relations
const buildRelatedRecordColumnsOrThrow = ({
  relationLabel,
  targetSelections,
  findTargetField,
}: {
  relationLabel: string;
  targetSelections: RecordExportSelection[];
  findTargetField: RecordExportSelectedFieldFinder;
}): RecordExportColumn[] => {
  if (targetSelections.length === 0) {
    throw new CustomError(
      doNotTranslate(
        `"${relationLabel}" needs at least one field of its related records`,
      ),
      'RECORD_EXPORT_EMPTY_RELATION_SELECTION',
    );
  }

  return targetSelections.flatMap((targetSelection) => {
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

    return buildScalarColumnsOrThrow({
      selection: targetSelection,
      selectedField: targetField,
    }).map((column) => ({
      ...column,
      label: computeLookupColumnLabel({
        relationFieldLabel: relationLabel,
        lookupTargetFieldLabel: column.label,
      }),
    }));
  });
};

const findEdgeNodeSelectionsOrThrow = (
  edgeSelections: RecordExportSelection[],
): RecordExportSelection[] =>
  edgeSelections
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

// Edges become list columns and every other selected field a summary column
const buildRelatedRecordsColumnsOrThrow = ({
  selection,
  selectedField,
}: {
  selection: RecordExportSelection;
  selectedField: Extract<
    RecordExportSelectedField,
    { kind: 'oneToManyRelation' }
  >;
}): RecordExportColumn[] => {
  const relationFieldName = getRecordExportSelectionKey(selection);
  const connectionSelections = withoutTypename(selection.selections);
  const edgeSelections = connectionSelections.filter(
    ({ fieldName }) => fieldName === 'edges',
  );

  if (connectionSelections.length === 0) {
    throw new CustomError(
      doNotTranslate(
        `"${selectedField.label}" needs its edges or at least one aggregate`,
      ),
      'RECORD_EXPORT_EMPTY_RELATION_SELECTION',
    );
  }

  const listColumns =
    edgeSelections.length > 0
      ? buildRelatedRecordColumnsOrThrow({
          relationLabel: selectedField.label,
          targetSelections: findEdgeNodeSelectionsOrThrow(edgeSelections),
          findTargetField: selectedField.findTargetField,
        }).map((column) => ({
          ...column,
          relationFieldName,
          isRelatedRecordList: true,
        }))
      : [];

  const aggregateColumns = connectionSelections
    .filter(({ fieldName }) => fieldName !== 'edges')
    .map(({ fieldName }): RecordExportColumn => {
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
        fieldName,
        label: computeLookupColumnLabel({
          relationFieldLabel: selectedField.label,
          lookupTargetFieldLabel: aggregate.label,
        }),
        type: aggregate.type,
        relationFieldName,
        aggregateOperation: aggregate.aggregateOperation,
      };
    });

  return [...listColumns, ...aggregateColumns];
};

// The columns of a record export are the fields its query selects, in selection order, after the id
export const buildRecordExportColumnsFromSelection = ({
  selections,
  findField,
}: {
  selections: RecordExportSelection[];
  findField: RecordExportSelectedFieldFinder;
}): RecordExportColumn[] => [
  RECORD_EXPORT_ID_COLUMN,
  ...withoutTypename(mergeRecordExportSelections(selections))
    .filter(({ fieldName }) => fieldName !== 'id')
    .flatMap((selection): RecordExportColumn[] => {
      const selectedField = findSelectedFieldOrThrow({ selection, findField });

      if (selectedField.kind === 'oneToManyRelation') {
        return buildRelatedRecordsColumnsOrThrow({ selection, selectedField });
      }

      if (selectedField.kind !== 'manyToOneRelation') {
        return buildScalarColumnsOrThrow({ selection, selectedField });
      }

      return buildRelatedRecordColumnsOrThrow({
        relationLabel: selectedField.label,
        targetSelections: withoutTypename(selection.selections),
        findTargetField: selectedField.findTargetField,
      }).map((column) => ({
        ...column,
        relationFieldName: getRecordExportSelectionKey(selection),
      }));
    }),
];
