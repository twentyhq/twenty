import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ getMessageAttachment: vi.fn() }));

vi.mock('@unipile/sdk', () => ({
  UnipileMessaging: class {
    getMessageAttachment = mocks.getMessageAttachment;
  },
}));

vi.mock('src/unipile/utils/get-unipile-request-options.util', () => ({
  getUnipileRequestOptions: () => ({ auth: 'key', throwOnError: true }),
}));

const { downloadUnipileMessageAttachment } =
  await import('src/unipile/utils/download-unipile-message-attachment.util');

const streamOf = ({
  chunks,
  onCancel,
}: {
  chunks: string[];
  onCancel?: () => void;
}) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(Buffer.from(chunk));
      }
      controller.close();
    },
    cancel: onCancel,
  });

const download = (maxSizeBytes: number) =>
  downloadUnipileMessageAttachment({
    accountId: 'acc_1',
    chatId: 'chat-1',
    messageId: 'message-1',
    attachmentId: 'attachment-1',
    maxSizeBytes,
    deadlineAtMs: Date.now() + 60_000,
  });

describe('downloadUnipileMessageAttachment', () => {
  beforeEach(() => {
    mocks.getMessageAttachment.mockReset();
  });

  it('returns the downloaded file', async () => {
    mocks.getMessageAttachment.mockResolvedValue({
      data: streamOf({ chunks: ['ab', 'cd'] }),
      response: new Response(),
    });

    await expect(download(10)).resolves.toEqual({
      content: Buffer.from('abcd'),
      rateLimit: undefined,
    });
    expect(mocks.getMessageAttachment).toHaveBeenCalledWith(
      expect.objectContaining({
        parseAs: 'stream',
        signal: expect.any(AbortSignal),
        path: {
          account_id: 'acc_1',
          chat_id: 'chat-1',
          message_id: 'message-1',
          attachment_id: 'attachment-1',
        },
      }),
    );
  });

  it('returns the Unipile rate limit of the download', async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 16, 10) });
    mocks.getMessageAttachment.mockResolvedValue({
      data: streamOf({ chunks: ['ab'] }),
      response: new Response(null, {
        headers: {
          'x-ratelimit-limit': '100',
          'x-ratelimit-remaining': '42',
          'x-ratelimit-reset': '3600',
        },
      }),
    });

    try {
      const { rateLimit } = await download(10);

      expect(rateLimit).toEqual({
        limit: 100,
        remaining: 42,
        resetAtMs: Date.UTC(2026, 11, 16, 11),
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops a download that goes over the size limit', async () => {
    const onCancel = vi.fn();

    mocks.getMessageAttachment.mockResolvedValue({
      data: streamOf({ chunks: ['abc', 'def', 'ghi'], onCancel }),
      response: new Response(),
    });

    await expect(download(4)).rejects.toThrow('larger than 4 bytes');
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
