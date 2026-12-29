import { type TwentyPermissionFlag } from 'twenty-shared/application';

export type ToolAccessPolicyVerdict =
  | { status: 'satisfied' }
  | { status: 'closedToCaller' }
  | {
      status: 'missingPermissionFlags';
      missingPermissionFlags: TwentyPermissionFlag[];
    };
