import { v4 } from 'uuid';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';

describe('Agent chat stream state', () => {
  let eventPublisherService: InboxEventPublisherService;

  const workspaceId = v4();

  const publishChunk = ({
    threadId,
    text,
    chunkWorkspaceId = workspaceId,
  }: {
    threadId: string;
    text: string;
    chunkWorkspaceId?: string;
  }) =>
    eventPublisherService.publish({
      threadId,
      workspaceId: chunkWorkspaceId,
      event: { type: 'stream-chunk', chunk: { type: 'text-delta', text } },
    });

  beforeAll(() => {
    eventPublisherService =
      getAppProviderByClassName<InboxEventPublisherService>(
        'InboxEventPublisherService',
      );
  });

  it('resets the chunks of the stream that failed', async () => {
    const threadId = v4();
    const streamId = v4();

    await eventPublisherService.startStreamState({
      threadId,
      workspaceId,
      streamId,
    });
    await publishChunk({ threadId, text: 'partial' });

    await eventPublisherService.resetOwnedStreamState({
      threadId,
      workspaceId,
      streamId,
    });

    const { chunks } = await eventPublisherService.getAccumulatedChunks({
      workspaceId,
      threadId,
    });

    expect(chunks).toEqual([]);
  });

  it('keeps the chunks of a stream that started after a dead one was released', async () => {
    const threadId = v4();
    const deadStreamId = v4();
    const nextStreamId = v4();

    await eventPublisherService.startStreamState({
      threadId,
      workspaceId,
      streamId: deadStreamId,
    });
    await publishChunk({ threadId, text: 'dead' });
    await eventPublisherService.resetOwnedStreamState({
      threadId,
      workspaceId,
      streamId: deadStreamId,
    });

    await eventPublisherService.startStreamState({
      threadId,
      workspaceId,
      streamId: nextStreamId,
    });
    await publishChunk({ threadId, text: 'next' });

    await eventPublisherService.resetOwnedStreamState({
      threadId,
      workspaceId,
      streamId: deadStreamId,
    });

    const { chunks, maxSeq } = await eventPublisherService.getAccumulatedChunks(
      {
        workspaceId,
        threadId,
      },
    );

    expect(chunks).toEqual([{ type: 'text-delta', text: 'next' }]);
    expect(maxSeq).toBe(1);
  });

  it('keeps the stream states of the same thread id in two workspaces apart', async () => {
    const threadId = v4();
    const streamId = v4();
    const otherWorkspaceId = v4();

    await eventPublisherService.startStreamState({
      threadId,
      workspaceId,
      streamId,
    });
    await publishChunk({ threadId, text: 'first workspace' });

    expect(
      await eventPublisherService.getAccumulatedChunks({
        workspaceId: otherWorkspaceId,
        threadId,
      }),
    ).toEqual({ chunks: [], maxSeq: 0 });

    await eventPublisherService.resetStreamState({
      workspaceId: otherWorkspaceId,
      threadId,
    });
    await eventPublisherService.resetOwnedStreamState({
      threadId,
      workspaceId: otherWorkspaceId,
      streamId,
    });
    await eventPublisherService.startStreamState({
      threadId,
      workspaceId: otherWorkspaceId,
      streamId: v4(),
    });
    await publishChunk({
      threadId,
      text: 'other workspace',
      chunkWorkspaceId: otherWorkspaceId,
    });

    expect(
      await eventPublisherService.getAccumulatedChunks({
        workspaceId,
        threadId,
      }),
    ).toEqual({
      chunks: [{ type: 'text-delta', text: 'first workspace' }],
      maxSeq: 1,
    });

    await eventPublisherService.resetOwnedStreamState({
      threadId,
      workspaceId,
      streamId,
    });

    expect(
      await eventPublisherService.getAccumulatedChunks({
        workspaceId,
        threadId,
      }),
    ).toEqual({ chunks: [], maxSeq: 0 });
  });
});
