// Approving without arguments runs the call with what the agent proposed
export type FrontComponentToolCallApprovalResponse =
  | { decision: 'approve'; arguments?: Record<string, unknown> }
  | { decision: 'reject' };
