export type AgentChatThreadAccessArgs = {
  workspaceId: string;
  workspaceMemberId: string;
  threadId: string;
  // set when the caller acts through an application, so its access is checked too
  applicationId?: string | null;
};
