import { type AppConnection } from 'twenty-sdk/logic-function';

export const compareLinkedinConnections = (
  first: Pick<AppConnection, 'id' | 'name'>,
  second: Pick<AppConnection, 'id' | 'name'>,
): number =>
  first.name.localeCompare(second.name) || first.id.localeCompare(second.id);
