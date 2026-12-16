import { type AgentStreamEvent } from '@/ai/types/AgentStreamEvent';
import { isAgentTurnEndEvent } from '@/ai/utils/is-agent-turn-end-event.util';

const TURN_END_EVENTS: AgentStreamEvent[] = [
  { type: 'message-persisted', messageId: 'message-id', turnId: 'turn-id' },
  { type: 'stream-ended' },
  { type: 'run-finished', turnId: 'turn-id' },
  { type: 'credits-exhausted' },
  { type: 'stream-error', code: 'STREAM_ERROR', message: 'Failed' },
];

describe('isAgentTurnEndEvent', () => {
  it.each(TURN_END_EVENTS)('ends the turn on $type', (event) => {
    expect(isAgentTurnEndEvent(event)).toBe(true);
  });

  it('does not end a turn on a message a member saved, which has no turn', () => {
    expect(
      isAgentTurnEndEvent({
        type: 'message-persisted',
        messageId: 'message-id',
      }),
    ).toBe(false);
  });

  it('does not end a turn on a chunk or a keepalive', () => {
    expect(isAgentTurnEndEvent({ type: 'keepalive' })).toBe(false);
    expect(
      isAgentTurnEndEvent({
        type: 'stream-chunk',
        chunk: { type: 'text-delta' },
      }),
    ).toBe(false);
  });
});
