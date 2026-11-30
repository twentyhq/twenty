import { type RecordGqlFields } from 'twenty-shared/types';
import { type RecordExportSelection } from 'twenty-shared/utils';

export const getRecordGqlFieldsFromRecordExportSelections = (
  selections: RecordExportSelection[],
): RecordGqlFields =>
  Object.fromEntries(
    selections.map(({ fieldName, selections: subSelections }) => [
      fieldName,
      subSelections.length > 0
        ? getRecordGqlFieldsFromRecordExportSelections(subSelections)
        : true,
    ]),
  );
