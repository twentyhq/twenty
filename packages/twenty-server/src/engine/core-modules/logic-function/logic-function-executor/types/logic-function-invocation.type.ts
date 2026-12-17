import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

// A caller must hold the function's required permission flags. A trigger (events, cron, lifecycle hooks,
// providers, workflow steps checked when built) is not checked; its user only bounds the run's data access.
export type LogicFunctionInvocation =
  // a caller without an auth context holds no flag
  | { type: 'caller'; authContext: WorkspaceAuthContext | undefined }
  | { type: 'trigger'; userId?: string; userWorkspaceId?: string };
