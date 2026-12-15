import { type InboxTurnCancellationReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-turn-cancellation-reason.enum';

// exactly one per started turn so started = completed + cancelled + failed on dashboards
export type InboxTurnOutcome =
  | {
      kind: 'completed';
      outcome: 'answered' | 'awaiting_user' | 'silent' | 'tools_only';
    }
  | {
      kind: 'cancelled';
      reason: InboxTurnCancellationReason;
    }
  | {
      kind: 'failed';
      failurePhase:
        | 'no_text'
        | 'credits_exhausted'
        | 'user_credits_exhausted'
        | 'interrupted'
        | 'content_filtered'
        | 'execution';
      errorCode?: string;
    };
