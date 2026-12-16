import camelCase from 'lodash.camelcase';

import { doNotTranslate } from '@/i18n/do-not-translate';
import {
  getRecordExportSelectionKey,
  type RecordExportRelationArguments,
  type RecordExportSelection,
} from '@/utils/csv/buildRecordExportColumnsFromSelection';
import { CustomError } from '@/utils/errors/CustomError';
import { pascalCase } from '@/utils/strings/pascalCase';
import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';
import { isDefined } from '@/utils/validation/isDefined';

type RelationArgumentVariable = {
  argumentName: string;
  variableName: string;
  variableType: string;
  value: NonNullable<
    RecordExportRelationArguments['filter' | 'orderBy' | 'first']
  >;
};

// Arguments go in as variables because some filter values are enums, which inline JSON cannot express
const getRelationArgumentVariables = (
  selection: Pick<
    RecordExportSelection,
    'fieldName' | 'responseKey' | 'arguments'
  >,
): RelationArgumentVariable[] => {
  if (!isDefined(selection.arguments)) {
    return [];
  }

  const { relationObjectNameSingular, filter, orderBy, first } =
    selection.arguments;
  const typeName = pascalCase(relationObjectNameSingular);
  const variablePrefix = getRecordExportSelectionKey(selection);

  const toVariable = ({
    argumentName,
    variableSuffix,
    variableType,
    value,
  }: Omit<RelationArgumentVariable, 'variableName' | 'value'> & {
    variableSuffix: string;
    value: RelationArgumentVariable['value'] | undefined;
  }): RelationArgumentVariable[] =>
    isDefined(value)
      ? [
          {
            argumentName,
            variableName: `${variablePrefix}${variableSuffix}`,
            variableType,
            value,
          },
        ]
      : [];

  return [
    ...toVariable({
      argumentName: 'filter',
      variableSuffix: 'Filter',
      variableType: `${typeName}FilterInput`,
      value: filter,
    }),
    ...toVariable({
      argumentName: 'orderBy',
      variableSuffix: 'OrderBy',
      variableType: `[${typeName}OrderByInput]`,
      value: orderBy,
    }),
    ...toVariable({
      argumentName: 'first',
      variableSuffix: 'First',
      variableType: 'Int',
      value: first,
    }),
  ];
};

const collectRelationArgumentVariables = (
  selections: RecordExportSelection[],
): RelationArgumentVariable[] =>
  selections.flatMap((selection) => [
    ...getRelationArgumentVariables(selection),
    ...collectRelationArgumentVariables(selection.selections),
  ]);

const serializeSelectionHead = (selection: RecordExportSelection): string => {
  const fieldWithAlias = isDefined(selection.responseKey)
    ? `${selection.responseKey}: ${selection.fieldName}`
    : selection.fieldName;
  const argumentVariables = getRelationArgumentVariables(selection);

  if (argumentVariables.length === 0) {
    return fieldWithAlias;
  }

  const serializedArguments = argumentVariables
    .map(
      ({ argumentName, variableName }) => `${argumentName}: $${variableName}`,
    )
    .join(', ');

  return `${fieldWithAlias}(${serializedArguments})`;
};

const serializeSelection = (selection: RecordExportSelection): string => {
  const head = serializeSelectionHead(selection);

  return selection.selections.length > 0
    ? `${head} { ${serializeSelections(selection.selections)} }`
    : head;
};

const serializeSelections = (selections: RecordExportSelection[]): string =>
  selections.map(serializeSelection).join(' ');

export const buildRecordExportQuery = ({
  objectNameSingular,
  objectNamePlural,
  selections,
}: {
  objectNameSingular: string;
  objectNamePlural: string;
  selections: RecordExportSelection[];
}): { query: string; variables: Record<string, unknown> } => {
  // The server derives resolver and type names through camelCase, and legacy names may not be camelCase
  const typeName = pascalCase(objectNameSingular);
  const relationArgumentVariables =
    collectRelationArgumentVariables(selections);
  const variableNames = relationArgumentVariables.map(
    ({ variableName }) => variableName,
  );
  const duplicateVariableName = variableNames.find(
    (variableName, index) => variableNames.indexOf(variableName) !== index,
  );

  if (isDefined(duplicateVariableName)) {
    throw new CustomError(
      doNotTranslate(
        `Two selections with arguments would both declare $${duplicateVariableName}: give them distinct response keys`,
      ),
      'RECORD_EXPORT_DUPLICATE_RELATION_ARGUMENTS',
    );
  }
  const variableDefinitions = [
    `$filter: ${typeName}FilterInput`,
    `$orderBy: [${typeName}OrderByInput]`,
    ...relationArgumentVariables.map(
      ({ variableName, variableType }) => `$${variableName}: ${variableType}`,
    ),
  ].join(', ');

  return {
    query: `query ExportRecords(${variableDefinitions}) { ${camelCase(objectNamePlural)}(filter: $filter, orderBy: $orderBy) { edges { node { ${isNonEmptyArray(selections) ? serializeSelections(selections) : 'id'} } } } }`,
    variables: Object.fromEntries(
      relationArgumentVariables.map(({ variableName, value }) => [
        variableName,
        value,
      ]),
    ),
  };
};
