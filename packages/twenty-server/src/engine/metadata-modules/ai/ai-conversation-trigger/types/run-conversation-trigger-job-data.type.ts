export type RunConversationTriggerJobData = {
  workspaceId: string;
  triggerUniversalIdentifier: string;
  // Names the occurrence, so a retry does not post it twice
  occurredAt: string;
};
