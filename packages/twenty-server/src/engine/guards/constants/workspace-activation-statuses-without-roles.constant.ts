import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

export const WORKSPACE_ACTIVATION_STATUSES_WITHOUT_ROLES = [
  WorkspaceActivationStatus.PENDING_CREATION,

  WorkspaceActivationStatus.CLAIMED,
  WorkspaceActivationStatus.ONGOING_CREATION,
];
