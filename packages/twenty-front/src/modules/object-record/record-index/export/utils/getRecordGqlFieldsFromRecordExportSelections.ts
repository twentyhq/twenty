import { getRelationWithArgumentsFromRecordExportSelection } from '@/object-record/record-index/export/utils/getRelationWithArgumentsFromRecordExportSelection';
import { type RecordGqlFields } from 'twenty-shared/types';
import { isDefined, type RecordExportSelection } from 'twenty-shared/utils';

export const getRecordGqlFieldsFromRecordExportSelections = (
  selections: RecordExportSelection[],
): RecordGqlFields =>
  Object.fromEntries(
    selections.map((selection) => {
      if (isDefined(selection.responseKey) && isDefined(selection.arguments)) {
        return [
          selection.responseKey,
          getRelationWithArgumentsFromRecordExportSelection(selection),
        ];
      }

      return [
        selection.fieldName,
        selection.selections.length > 0
          ? getRecordGqlFieldsFromRecordExportSelections(selection.selections)
          : true,
      ];
    }),
  );
