import { type RecordExportSelection } from 'twenty-shared/utils';

import { type GraphqlFieldSelection } from 'src/engine/api/graphql/workspace-resolver-builder/types/graphql-field-selection.type';

// findMany's formatter keys a relation loaded with arguments by its response key, so the columns read it there
export const toRecordExportSelections = (
  fieldSelections: GraphqlFieldSelection[],
): RecordExportSelection[] =>
  fieldSelections.map((fieldSelection) => ({
    fieldName: fieldSelection.fieldName,
    selections: toRecordExportSelections(fieldSelection.selections),
    ...(Object.keys(fieldSelection.arguments).length > 0 && {
      responseKey: fieldSelection.responseKey,
    }),
  }));
