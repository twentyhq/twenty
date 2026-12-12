import { z } from 'zod';

import { type CallRecordingFollowUpPlan } from 'src/logic-functions/types/call-recording-follow-up-plan.type';

const followUpProposalSchema = z.object({
  toolName: z.string(),
  arguments: z.record(z.string(), z.unknown()),
  summary: z.string(),
});

const callRecordingFollowUpPlanSchema: z.ZodType<CallRecordingFollowUpPlan> =
  z.discriminatedUnion('status', [
    z.object({
      status: z.literal('PLANNED'),
      proposalsByWorkspaceMemberId: z.record(
        z.string(),
        z.array(followUpProposalSchema),
      ),
      droppedActionCount: z.number(),
    }),
    z.object({
      status: z.literal('SKIPPED'),
      reason: z.enum(['no-recipients', 'no-tools', 'no-transcript']),
    }),
    z.object({ status: z.literal('FAILED'), reason: z.string() }),
  ]);

export const parseCallRecordingFollowUpPlan = (
  value: unknown,
): CallRecordingFollowUpPlan | undefined => {
  const parsedPlan = callRecordingFollowUpPlanSchema.safeParse(value);

  return parsedPlan.success ? parsedPlan.data : undefined;
};
