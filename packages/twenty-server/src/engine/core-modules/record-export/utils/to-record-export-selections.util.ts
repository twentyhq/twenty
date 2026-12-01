import { type RecordExportSelection } from 'twenty-shared/utils';

import { type GraphqlFieldSelection } from 'src/engine/api/graphql/workspace-resolver-builder/types/graphql-field-selection.type';
import { computeSelectionKey } from 'src/engine/api/graphql/workspace-resolver-builder/utils/compute-selection-key.util';

// The query runner keys a relation loaded with arguments by its selection key, not by its alias
export const toRecordExportSelections = (
  fieldSelections: GraphqlFieldSelection[],
): RecordExportSelection[] =>
  fieldSelections.map((fieldSelection) => ({
    fieldName: fieldSelection.fieldName,
    selections: toRecordExportSelections(fieldSelection.selections),
    ...(Object.keys(fieldSelection.arguments).length > 0 && {
      responseKey: computeSelectionKey(fieldSelection),
    }),
  }));
