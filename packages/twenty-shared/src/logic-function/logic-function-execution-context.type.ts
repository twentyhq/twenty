export type LogicFunctionExecutionContext = {
  retryCount: number;
  maxRetries: number;
  workspaceId: string;
  // Null for cron, install hooks and unauthenticated webhooks.
  userWorkspaceId: string | null;
  workspaceMemberId: string | null;
  // Connection ids the server checked the workflow editor may use, so the app can act with them in any run
  authorizedConnectionIds: string[];
};

export type LogicFunctionRetryContext = Pick<
  LogicFunctionExecutionContext,
  'retryCount' | 'maxRetries'
>;
