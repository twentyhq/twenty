export type SendScheduledCampaignJobData = {
  workspaceId: string;
  campaignId: string;
  userWorkspaceId: string;
  scheduledAt: string;
  spreadOverMinutes?: number;
};
