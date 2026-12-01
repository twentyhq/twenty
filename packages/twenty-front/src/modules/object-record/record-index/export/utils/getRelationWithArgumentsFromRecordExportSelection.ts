import { type RecordGqlFieldsRelationWithArguments } from 'twenty-shared/types';
import { type RecordExportSelection } from 'twenty-shared/utils';

// Related records export their own fields and composite sub-fields only, never further relations
const getRelatedRecordGqlFields = (selections: RecordExportSelection[]) =>
  Object.fromEntries(
    selections.map(({ fieldName, selections: subSelections }) => [
      fieldName,
      subSelections.length > 0
        ? Object.fromEntries(
            subSelections.map((subSelection) => [subSelection.fieldName, true]),
          )
        : true,
    ]),
  );

// Read a connection selection back as the relation the table queries, so both key the record the same way
export const getRelationWithArgumentsFromRecordExportSelection = ({
  fieldName,
  arguments: relationArguments,
  selections,
}: RecordExportSelection): RecordGqlFieldsRelationWithArguments => {
  const nodeSelections = selections
    .filter((selection) => selection.fieldName === 'edges')
    .flatMap((edgeSelection) => edgeSelection.selections)
    .filter((edgeSelection) => edgeSelection.fieldName === 'node')
    .flatMap((nodeSelection) => nodeSelection.selections);

  return {
    relationFieldName: fieldName,
    ...relationArguments,
    aggregateGqlFieldNames: selections
      .filter((selection) => selection.fieldName !== 'edges')
      .map((selection) => selection.fieldName),
    recordGqlFields: {
      id: true,
      ...getRelatedRecordGqlFields(nodeSelections),
    },
  };
};
