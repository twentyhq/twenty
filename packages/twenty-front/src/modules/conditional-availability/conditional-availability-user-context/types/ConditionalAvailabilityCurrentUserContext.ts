import {
  type ConditionalEvaluationCurrentRole,
  type ConditionalEvaluationCurrentWorkspaceMember,
} from 'twenty-shared/conditional-evaluation';

export type ConditionalAvailabilityCurrentUserContext = {
  featureFlags: Record<string, boolean>;
  permissionFlags: Record<string, boolean>;
  currentRole: ConditionalEvaluationCurrentRole;
  currentWorkspaceMember: ConditionalEvaluationCurrentWorkspaceMember;
};
