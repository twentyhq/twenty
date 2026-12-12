import { type EmailOperation } from 'twenty-shared/types';

export type ConnectedAccountToolCapability =
  | EmailOperation
  | 'CREATE_CALENDAR_EVENT';
