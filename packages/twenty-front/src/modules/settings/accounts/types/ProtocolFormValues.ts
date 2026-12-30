import { type ConnectionFormValues } from '@/settings/accounts/types/ConnectionFormValues';
import { type AccountType } from 'twenty-shared/constants';

export type ProtocolFormValues = NonNullable<ConnectionFormValues[AccountType]>;
