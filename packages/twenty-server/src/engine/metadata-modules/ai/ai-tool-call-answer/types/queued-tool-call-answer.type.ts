export type QueuedToolCallAnswer = {
  output: Record<string, unknown>;
  workspaceMemberId: string;
  applicationId: string | null;
};
