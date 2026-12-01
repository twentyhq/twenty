import { type RecordExportSelection } from '@/utils/csv/buildRecordExportFieldsFromSelection';
import { capitalize } from '@/utils/strings/capitalize';
import { isDefined } from '@/utils/validation/isDefined';

type RelationArgumentVariable = {
  argumentName: string;
  variableName: string;
  variableType: string;
  value: unknown;
};

const getSelectionKey = ({ fieldName, responseKey }: RecordExportSelection) =>
  responseKey ?? fieldName;

// Arguments go in as variables because some filter values are enums, which inline JSON cannot express
const getRelationArgumentVariables = (
  selection: RecordExportSelection,
): RelationArgumentVariable[] => {
  if (!isDefined(selection.arguments)) {
    return [];
  }

  const { relationObjectNameSingular, filter, orderBy, first } =
    selection.arguments;
  const typeName = capitalize(relationObjectNameSingular);
  const variablePrefix = getSelectionKey(selection);

  return [
    {
      argumentName: 'filter',
      variableName: `${variablePrefix}Filter`,
      variableType: `${typeName}FilterInput`,
      value: filter,
    },
    {
      argumentName: 'orderBy',
      variableName: `${variablePrefix}OrderBy`,
      variableType: `[${typeName}OrderByInput]`,
      value: orderBy,
    },
    {
      argumentName: 'first',
      variableName: `${variablePrefix}First`,
      variableType: 'Int',
      value: first,
    },
  ].filter(({ value }) => isDefined(value));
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
  const typeName = capitalize(objectNameSingular);
  const relationArgumentVariables =
    collectRelationArgumentVariables(selections);
  const variableDefinitions = [
    `$filter: ${typeName}FilterInput`,
    `$orderBy: [${typeName}OrderByInput]`,
    ...relationArgumentVariables.map(
      ({ variableName, variableType }) => `$${variableName}: ${variableType}`,
    ),
  ].join(', ');

  return {
    query: `query ExportRecords(${variableDefinitions}) { ${objectNamePlural}(filter: $filter, orderBy: $orderBy) { edges { node { ${serializeSelections(selections)} } } } }`,
    variables: Object.fromEntries(
      relationArgumentVariables.map(({ variableName, value }) => [
        variableName,
        value,
      ]),
    ),
  };
};
