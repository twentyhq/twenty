import { doNotTranslate } from '@/i18n/do-not-translate';
import { COMPOSITE_FIELD_SUB_FIELD_LABELS } from '@/constants/CompositeFieldSubFieldLabels';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type buildRecordExportColumns } from '@/utils/csv/buildRecordExportColumns';
import { computeRecordExportJoinColumnLabel } from '@/utils/csv/computeRecordExportJoinColumnLabel';
import { CustomError } from '@/utils/errors/CustomError';
import { isDefined } from '@/utils/validation/isDefined';
import { computeLookupColumnLabel } from '@/utils/views/computeLookupColumnLabel';

type RecordExportField = Parameters<typeof buildRecordExportColumns>[0][number];

export type RecordExportSelection = {
  fieldName: string;
  selections: RecordExportSelection[];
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

// Aliases can select a field more than once, and each field is still one set of columns
const mergeSelections = (
  selections: RecordExportSelection[],
): RecordExportSelection[] =>
  selections
    .reduce<RecordExportSelection[]>((mergedSelections, selection) => {
      const existingSelection = mergedSelections.find(
        ({ fieldName }) => fieldName === selection.fieldName,
      );

      if (!isDefined(existingSelection)) {
        return [...mergedSelections, selection];
      }

      return mergedSelections.map((mergedSelection) =>
        mergedSelection === existingSelection
          ? {
              fieldName: mergedSelection.fieldName,
              selections: [
                ...mergedSelection.selections,
                ...selection.selections,
              ],
            }
          : mergedSelection,
      );
    }, [])
    .map(({ fieldName, selections: subSelections }) => ({
      fieldName,
      selections: mergeSelections(subSelections),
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

const toScalarExportFieldOrThrow = ({
  selection,
  selectedField,
}: {
  selection: RecordExportSelection;
  selectedField: Exclude<
    RecordExportSelectedField,
    { kind: 'manyToOneRelation' | 'unsupported' }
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

  const subFieldNames = selection.selections
    .filter((subSelection) => !isTypenameSelection(subSelection))
    .map(({ fieldName }) => fieldName);
  const knownSubFieldNames = new Set(
    Object.keys(FIELD_SUB_FIELD_LABELS[selectedField.type] ?? {}),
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

  return {
    name: selectedField.name,
    label: selectedField.label,
    type: selectedField.type,
    subFieldLabels: selectedField.subFieldLabels,
    ...(subFieldNames.length > 0 && { subFieldNames }),
  };
};

// The columns of a record export are the fields its query selects, in selection order
export const buildRecordExportFieldsFromSelection = ({
  selections,
  findField,
}: {
  selections: RecordExportSelection[];
  findField: RecordExportSelectedFieldFinder;
}): RecordExportField[] =>
  mergeSelections(selections)
    .filter((selection) => !isTypenameSelection(selection))
    .flatMap((selection): RecordExportField[] => {
      const selectedField = findSelectedFieldOrThrow({ selection, findField });

      if (selectedField.kind !== 'manyToOneRelation') {
        return [toScalarExportFieldOrThrow({ selection, selectedField })];
      }

      const targetSelections = selection.selections.filter(
        (targetSelection) => !isTypenameSelection(targetSelection),
      );

      if (targetSelections.length === 0) {
        throw new CustomError(
          doNotTranslate(
            `"${selectedField.label}" needs at least one field of its related record`,
          ),
          'RECORD_EXPORT_EMPTY_RELATION_SELECTION',
        );
      }

      return targetSelections.map((targetSelection) => {
        const targetField = findSelectedFieldOrThrow({
          selection: targetSelection,
          findField: selectedField.findTargetField,
        });

        if (targetField.kind === 'manyToOneRelation') {
          throw new CustomError(
            doNotTranslate(
              `"${selectedField.label}" can only export fields of its related record, not their relations`,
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
            relationFieldLabel: selectedField.label,
            lookupTargetFieldLabel: targetExportField.label,
          }),
          relationFieldName: selectedField.name,
        };
      });
    });
