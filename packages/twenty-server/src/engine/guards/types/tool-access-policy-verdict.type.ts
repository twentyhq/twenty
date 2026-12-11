import { type PermissionFlagType } from 'twenty-shared/constants';

export type ToolAccessPolicyVerdict =
  | { status: 'satisfied' }
  | { status: 'closedToCaller' }
  | {
      status: 'missingPermissionFlags';
      missingPermissionFlags: PermissionFlagType[];
    };
