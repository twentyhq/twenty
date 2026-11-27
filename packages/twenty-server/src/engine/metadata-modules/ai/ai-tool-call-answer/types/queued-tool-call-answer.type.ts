// kept next to a queued call's result until its batch runs it as the member who approved it
export type QueuedToolCallAnswer = {
  output: Record<string, unknown>;
  workspaceMemberId: string;
};
