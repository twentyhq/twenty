import { type AppConnection } from 'twenty-sdk/logic-function';

export type GetConnection = (
  connectionId: string,
) => Promise<Pick<AppConnection, 'accessToken'>>;
