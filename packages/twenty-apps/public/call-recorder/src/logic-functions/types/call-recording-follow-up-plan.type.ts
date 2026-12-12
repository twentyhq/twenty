import { type FollowUpProposal } from 'src/logic-functions/types/follow-up-proposal.type';

export type CallRecordingFollowUpPlan =
  | {
      status: 'PLANNED';
      proposalsByWorkspaceMemberId: Record<string, FollowUpProposal[]>;
      droppedActionCount: number;
    }
  | {
      status: 'SKIPPED';
      reason: 'no-recipients' | 'no-tools' | 'no-transcript';
    }
  | { status: 'FAILED'; reason: string };
