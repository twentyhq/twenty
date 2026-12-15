import { type InboxSubscriptionEvent } from 'twenty-shared/ai';

import { createInboxLiveEventFilter } from 'src/engine/metadata-modules/ai/ai-chat/utils/create-inbox-live-event-filter.util';

const EMPTY_CHUNK = { type: 'message-metadata', messageMetadata: {} };

const toChunkEvent = (
  chunk: Record<string, unknown>,
): InboxSubscriptionEvent => ({ type: 'stream-chunk', chunk, seq: 1 });

describe('createInboxLiveEventFilter', () => {
  it('shows only the text of a reply streamed for another member', async () => {
    const filterVisibleEvent = createInboxLiveEventFilter({
      isStreamingTurnHidden: async () => true,
    });
    const textChunk = toChunkEvent({
      type: 'text-delta',
      id: 'text-1',
      delta: 'Acme renews in May',
    });

    expect(
      await filterVisibleEvent(
        toChunkEvent({
          type: 'tool-output-available',
          toolCallId: 'call-1',
          output: { email: 'ceo@acme.com' },
        }),
      ),
    ).toEqual(toChunkEvent(EMPTY_CHUNK));
    expect(await filterVisibleEvent(textChunk)).toEqual(textChunk);
    expect(await filterVisibleEvent({ type: 'queue-updated' })).toEqual({
      type: 'queue-updated',
    });
  });

  it('checks again who opened the turn when a new reply starts', async () => {
    const isStreamingTurnHidden = jest
      .fn<Promise<boolean>, []>()
      .mockResolvedValue(false);
    const filterVisibleEvent = createInboxLiveEventFilter({
      isStreamingTurnHidden,
    });
    const reasoningChunk = toChunkEvent({
      type: 'reasoning-delta',
      id: 'reasoning-1',
      delta: 'Their notes',
    });

    expect(isStreamingTurnHidden).not.toHaveBeenCalled();
    expect(await filterVisibleEvent(reasoningChunk)).toEqual(reasoningChunk);

    isStreamingTurnHidden.mockResolvedValue(true);
    await filterVisibleEvent(toChunkEvent({ type: 'start' }));

    expect(await filterVisibleEvent(reasoningChunk)).toEqual(
      toChunkEvent(EMPTY_CHUNK),
    );
    expect(isStreamingTurnHidden).toHaveBeenCalledTimes(2);
  });
});
