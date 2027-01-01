import { type RecordGqlOperationVariables } from 'twenty-shared/types';

export const getQueryIdentifier = ({
  objectNameSingular,
  filter,
  orderBy,
  limit,
  cursorFilter,
}: RecordGqlOperationVariables & {
  objectNameSingular: string;
}) =>
  objectNameSingular +
  JSON.stringify(filter) +
  JSON.stringify(orderBy) +
  limit +
  (cursorFilter ? JSON.stringify(cursorFilter) : undefined);
