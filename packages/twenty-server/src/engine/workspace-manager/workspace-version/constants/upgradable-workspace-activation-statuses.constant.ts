import {
  PROVISIONED_WORKSPACE_ACTIVATION_STATUSES,
  WorkspaceActivationStatus,
} from 'twenty-shared/workspace';

export const UPGRADABLE_WORKSPACE_ACTIVATION_STATUSES: WorkspaceActivationStatus[] =
  [
    ...PROVISIONED_WORKSPACE_ACTIVATION_STATUSES,
    WorkspaceActivationStatus.PRE_CREATED,
  ];
