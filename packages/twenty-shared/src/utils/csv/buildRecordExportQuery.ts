import { type RecordExportSelection } from '@/utils/csv/buildRecordExportFieldsFromSelection';
import { capitalize } from '@/utils/strings/capitalize';

const serializeSelections = (selections: RecordExportSelection[]): string =>
  selections
    .map(({ fieldName, selections: subSelections }) =>
      subSelections.length > 0
        ? `${fieldName} { ${serializeSelections(subSelections)} }`
        : fieldName,
    )
    .join(' ');

export const buildRecordExportQuery = ({
  objectNameSingular,
  objectNamePlural,
  selections,
}: {
  objectNameSingular: string;
  objectNamePlural: string;
  selections: RecordExportSelection[];
}): string => {
  const typeName = capitalize(objectNameSingular);

  return `query ExportRecords($filter: ${typeName}FilterInput, $orderBy: [${typeName}OrderByInput]) { ${objectNamePlural}(filter: $filter, orderBy: $orderBy) { edges { node { ${serializeSelections(selections)} } } } }`;
};
