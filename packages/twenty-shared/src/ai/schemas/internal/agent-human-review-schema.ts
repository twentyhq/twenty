import { z } from 'zod';

export const agentReviewerSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('WORKSPACE_MEMBER'),
    workspaceMemberId: z.uuid(),
  }),
  z.object({
    type: z.literal('INBOX_CHANNEL'),
    inboxChannelId: z.uuid(),
  }),
]);

export const agentHumanReviewSchema = z.object({
  reviewer: agentReviewerSchema,
  // when to ask; without it the agent decides on its own
  instructions: z.string().optional(),
});
