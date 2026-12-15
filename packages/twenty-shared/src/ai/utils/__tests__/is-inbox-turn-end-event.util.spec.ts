import { type InboxSubscriptionEvent } from '@/ai/types/InboxSubscriptionEvent';
import { isInboxTurnEndEvent } from '@/ai/utils/is-inbox-turn-end-event.util';

const TURN_END_EVENTS: InboxSubscriptionEvent[] = [
  { type: 'message-persisted', messageId: 'message-id', turnId: 'turn-id' },
  { type: 'stream-ended' },
  { type: 'run-finished', turnId: 'turn-id' },
  { type: 'credits-exhausted' },
  { type: 'stream-error', code: 'STREAM_ERROR', message: 'Failed' },
];

describe('isInboxTurnEndEvent', () => {
  it.each(TURN_END_EVENTS)('ends the turn on $type', (event) => {
    expect(isInboxTurnEndEvent(event)).toBe(true);
  });

  it('does not end a turn on a message a member saved, which has no turn', () => {
    expect(
      isInboxTurnEndEvent({
        type: 'message-persisted',
        messageId: 'message-id',
      }),
    ).toBe(false);
  });

  it('does not end a turn on a chunk or a keepalive', () => {
    expect(isInboxTurnEndEvent({ type: 'keepalive' })).toBe(false);
    expect(
      isInboxTurnEndEvent({
        type: 'stream-chunk',
        chunk: { type: 'text-delta' },
      }),
    ).toBe(false);
  });
});
