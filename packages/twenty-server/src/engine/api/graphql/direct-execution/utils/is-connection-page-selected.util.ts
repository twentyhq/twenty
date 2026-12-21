import { CONNECTION_PAGE_FIELD_NAMES } from 'src/engine/api/graphql/direct-execution/constants/connection-page-field-names.constant';
import { type GraphqlFieldSelection } from 'src/engine/api/graphql/workspace-resolver-builder/types/graphql-field-selection.type';

export const isConnectionPageSelected = (
  fieldSelections: GraphqlFieldSelection[],
) =>
  fieldSelections.some(({ fieldName }) =>
    CONNECTION_PAGE_FIELD_NAMES.includes(fieldName),
  );
