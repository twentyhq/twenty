import { type RecordExportSelection } from 'twenty-shared/utils';

import { type GraphqlFieldSelection } from 'src/engine/api/graphql/workspace-resolver-builder/types/graphql-field-selection.type';

export const toRecordExportSelections = (
  fieldSelections: GraphqlFieldSelection[],
): RecordExportSelection[] =>
  fieldSelections.map(({ fieldName, responseKey, selections }) => ({
    fieldName,
    selections: toRecordExportSelections(selections),
    ...(responseKey !== fieldName && { responseKey }),
  }));
