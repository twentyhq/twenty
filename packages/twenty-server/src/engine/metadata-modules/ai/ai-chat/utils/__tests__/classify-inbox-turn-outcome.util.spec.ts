import {
  type ExtendedUIMessagePart,
  isSilentInboxMessageParts,
} from 'twenty-shared/ai';

import { InboxTurnCancellationReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-turn-cancellation-reason.enum';
import {
  classifyInboxTurnOutcome,
  resolveSupersededTurnOutcome,
} from 'src/engine/metadata-modules/ai/ai-chat/utils/classify-inbox-turn-outcome.util';
import { hasReplyText } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-reply-text.util';

const baseTurn = {
  hasText: true,
  isAborted: false,
  isAwaitingUserAnswer: false,
  isSilent: false,
  stopReason: null,
};

describe('classifyInboxTurnOutcome', () => {
  it('counts a turn that replied with text as answered', () => {
    expect(classifyInboxTurnOutcome(baseTurn)).toEqual({
      kind: 'completed',
      outcome: 'answered',
    });
  });

  it('counts a turn that ended on a question as completed, not abandoned', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: false,
        isAwaitingUserAnswer: true,
      }),
    ).toEqual({ kind: 'completed', outcome: 'awaiting_user' });
  });

  it('keeps a question asked mid-cancellation as awaiting the user', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        isAborted: true,
        isAwaitingUserAnswer: true,
      }),
    ).toEqual({ kind: 'completed', outcome: 'awaiting_user' });
  });

  it('counts a cancelled turn as cancelled rather than failed', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: false,
        isAborted: true,
      }),
    ).toEqual({
      kind: 'cancelled',
      reason: InboxTurnCancellationReason.USER_CANCELLED,
    });
  });

  it('fails a turn whose stream ended without a finish signal, even with text', () => {
    expect(
      classifyInboxTurnOutcome({ ...baseTurn, isInterrupted: true }),
    ).toEqual({ kind: 'failed', failurePhase: 'interrupted' });
  });

  it('fails an interrupted background run rather than taking its partial result', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        isInterrupted: true,
        isTextReplyRequired: false,
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'interrupted' });
  });

  it('counts an interrupted turn the member stopped as cancelled', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        isAborted: true,
        isInterrupted: true,
      }),
    ).toEqual({
      kind: 'cancelled',
      reason: InboxTurnCancellationReason.USER_CANCELLED,
    });
  });

  it('counts a turn that chose not to reply as silent rather than failed', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: false,
        isSilent: true,
      }),
    ).toEqual({ kind: 'completed', outcome: 'silent' });
  });

  it('counts a reply as answered even when it also chose silence', () => {
    expect(classifyInboxTurnOutcome({ ...baseTurn, isSilent: true })).toEqual({
      kind: 'completed',
      outcome: 'answered',
    });
  });

  it('counts an empty reply as a no_text failure', () => {
    const parts: ExtendedUIMessagePart[] = [
      { type: 'step-start' },
      { type: 'reasoning', text: '', state: 'done' },
      { type: 'text', text: '  ' },
    ];

    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: hasReplyText(parts),
        isSilent: isSilentInboxMessageParts(parts),
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'no_text' });
  });

  it('completes a turn that only ran tools rather than failing it', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: false,
        isToolsOnly: true,
      }),
    ).toEqual({ kind: 'completed', outcome: 'tools_only' });
  });

  it('keeps the credits failure of a turn cut off after its tools', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: false,
        isToolsOnly: true,
        stopReason: 'workspaceAllowance',
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'credits_exhausted' });
  });

  it('separates running out of credits from an empty reply', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: false,
        stopReason: 'workspaceAllowance',
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'credits_exhausted' });
  });

  it('separates a member running out of their own credits from the workspace running out', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: false,
        stopReason: 'userAllowance',
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'user_credits_exhausted' });
  });

  it('still counts a turn that produced text before the user credits ran out as answered', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        stopReason: 'userAllowance',
      }),
    ).toEqual({ kind: 'completed', outcome: 'answered' });
  });

  it('fails a turn the provider refused without any text as content filtered', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        hasText: false,
        isContentFiltered: true,
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'content_filtered' });
  });

  it('fails a reply the provider cut off midway rather than counting it as answered', () => {
    expect(
      classifyInboxTurnOutcome({ ...baseTurn, isContentFiltered: true }),
    ).toEqual({ kind: 'failed', failurePhase: 'content_filtered' });
  });

  it('keeps a turn the member stopped as cancelled even if the provider refused it', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        isAborted: true,
        isContentFiltered: true,
      }),
    ).toEqual({
      kind: 'cancelled',
      reason: InboxTurnCancellationReason.USER_CANCELLED,
    });
  });

  it('still counts a turn that produced text before credits ran out as answered', () => {
    expect(
      classifyInboxTurnOutcome({
        ...baseTurn,
        stopReason: 'workspaceAllowance',
      }),
    ).toEqual({ kind: 'completed', outcome: 'answered' });
  });
});

describe('classifyInboxTurnOutcome for a background run', () => {
  const runTurn = {
    hasText: false,
    isAborted: false,
    isAwaitingUserAnswer: false,
    isSilent: false,
    isTextReplyRequired: false,
  };

  it('completes a run that ends on tool calls without writing a reply', () => {
    expect(classifyInboxTurnOutcome({ ...runTurn, stopReason: null })).toEqual({
      kind: 'completed',
      outcome: 'answered',
    });
  });

  it('still fails a run that ran out of credits before writing anything', () => {
    expect(
      classifyInboxTurnOutcome({
        ...runTurn,
        stopReason: 'workspaceAllowance',
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'credits_exhausted' });
  });

  it('fails a run the provider refused rather than completing it', () => {
    expect(
      classifyInboxTurnOutcome({
        ...runTurn,
        isContentFiltered: true,
        stopReason: null,
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'content_filtered' });
  });

  it('fails a run that ran out of credits even after writing a reply', () => {
    expect(
      classifyInboxTurnOutcome({
        ...runTurn,
        hasText: true,
        stopReason: 'workspaceAllowance',
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'credits_exhausted' });
  });
});

describe('resolveSupersededTurnOutcome', () => {
  it('keeps a credits failure rather than filing it as a cancellation', () => {
    expect(
      resolveSupersededTurnOutcome({
        kind: 'failed',
        failurePhase: 'credits_exhausted',
      }),
    ).toEqual({ kind: 'failed', failurePhase: 'credits_exhausted' });
  });

  it('keeps a no_text failure', () => {
    expect(
      resolveSupersededTurnOutcome({ kind: 'failed', failurePhase: 'no_text' }),
    ).toEqual({ kind: 'failed', failurePhase: 'no_text' });
  });

  it('supersedes a completed turn, whose answer may never have landed', () => {
    expect(
      resolveSupersededTurnOutcome({ kind: 'completed', outcome: 'answered' }),
    ).toEqual({
      kind: 'cancelled',
      reason: InboxTurnCancellationReason.SUPERSEDED,
    });
  });

  it('supersedes a turn that was awaiting a user answer', () => {
    expect(
      resolveSupersededTurnOutcome({
        kind: 'completed',
        outcome: 'awaiting_user',
      }),
    ).toEqual({
      kind: 'cancelled',
      reason: InboxTurnCancellationReason.SUPERSEDED,
    });
  });

  it('supersedes a user cancellation', () => {
    expect(
      resolveSupersededTurnOutcome({
        kind: 'cancelled',
        reason: InboxTurnCancellationReason.USER_CANCELLED,
      }),
    ).toEqual({
      kind: 'cancelled',
      reason: InboxTurnCancellationReason.SUPERSEDED,
    });
  });
});
