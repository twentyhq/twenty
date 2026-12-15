import { type CommandMenuContextApi } from 'twenty-shared/types';

export type ConditionalAvailabilityCurrentUserContext = Pick<
  CommandMenuContextApi,
  'featureFlags' | 'permissionFlags' | 'currentRole' | 'currentWorkspaceMember'
>;
