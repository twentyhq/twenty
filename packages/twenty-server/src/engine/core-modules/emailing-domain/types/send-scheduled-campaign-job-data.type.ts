export type SendScheduledCampaignJobData = {
  workspaceId: string;
  campaignId: string;
  userWorkspaceId: string;
  applicationId?: string;
  scheduledAt: string;
  spreadOverMinutes?: number;
};
