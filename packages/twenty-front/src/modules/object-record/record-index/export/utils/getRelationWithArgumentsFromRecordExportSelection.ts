import { TOTAL_COUNT_GQL_FIELD_NAME } from 'twenty-shared/constants';
import { type RecordGqlFieldsRelationWithArguments } from 'twenty-shared/types';
import { isDefined, type RecordExportSelection } from 'twenty-shared/utils';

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
  const edgeSelections = selections.filter(
    (selection) => selection.fieldName === 'edges',
  );
  const nodeSelections = edgeSelections
    .flatMap((edgeSelection) => edgeSelection.selections)
    .filter((edgeChildSelection) => edgeChildSelection.fieldName === 'node')
    .flatMap((nodeSelection) => nodeSelection.selections);
  const filter = relationArguments?.filter;
  const orderBy = relationArguments?.orderBy;
  const first = relationArguments?.first;

  return {
    relationFieldName: fieldName,
    ...(isDefined(filter) && { filter }),
    ...(isDefined(orderBy) && { orderBy }),
    ...(isDefined(first) && { first }),
    // A list ends with the count of the related records it leaves out
    aggregateGqlFieldNames: [
      ...new Set([
        ...selections
          .filter((selection) => selection.fieldName !== 'edges')
          .map((selection) => selection.fieldName),
        ...(edgeSelections.length > 0 ? [TOTAL_COUNT_GQL_FIELD_NAME] : []),
      ]),
    ],
    recordGqlFields: {
      id: true,
      ...getRelatedRecordGqlFields(nodeSelections),
    },
  };
};
