import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type WhatsappMessageAttachmentRecord } from 'src/logic-functions/utils/find-whatsapp-message-attachments-page.util';

const mocks = vi.hoisted(() => ({
  listMessageChannels: vi.fn(),
  findWhatsappMessageAttachmentsPage: vi.fn(),
  downloadTwentyFile: vi.fn(),
  attachWhatsappFilesToPersons: vi.fn(),
  enqueueWhatsappBackfillPersonFilesJob: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listMessageChannels: mocks.listMessageChannels,
}));

vi.mock(
  'src/logic-functions/utils/find-whatsapp-message-attachments-page.util',
  () => ({
    findWhatsappMessageAttachmentsPage:
      mocks.findWhatsappMessageAttachmentsPage,
  }),
);

vi.mock('src/logic-functions/utils/download-twenty-file.util', () => ({
  downloadTwentyFile: mocks.downloadTwentyFile,
}));

vi.mock(
  'src/logic-functions/utils/attach-whatsapp-files-to-persons.util',
  () => ({
    attachWhatsappFilesToPersons: mocks.attachWhatsappFilesToPersons,
  }),
);

vi.mock(
  'src/logic-functions/utils/enqueue-whatsapp-backfill-person-files-job.util',
  () => ({
    enqueueWhatsappBackfillPersonFilesJob:
      mocks.enqueueWhatsappBackfillPersonFilesJob,
  }),
);

const { whatsappBackfillPersonFilesHandler } =
  await import('src/logic-functions/whatsapp-backfill-person-files');

const CHANNEL_HANDLE = '+33611111111';
const IMPORTED_BEFORE = '2026-12-11T16:00:00.000Z';

const buildAttachment = (
  overrides: Partial<WhatsappMessageAttachmentRecord> = {},
): WhatsappMessageAttachmentRecord => ({
  id: 'source-attachment-1',
  cursor: 'cursor-1',
  label: 'Proposal.pdf',
  url: 'https://twenty.example/files/proposal.pdf',
  messageChannelIds: ['whatsapp-channel'],
  participants: [
    { role: 'FROM', handle: '+33622222222', personId: 'priya-id' },
    { role: 'TO', handle: CHANNEL_HANDLE },
  ],
  ...overrides,
});

describe('whatsappBackfillPersonFilesHandler', () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    mocks.listMessageChannels.mockResolvedValue([
      {
        id: 'whatsapp-channel',
        handle: CHANNEL_HANDLE,
        visibility: 'SHARE_EVERYTHING',
      },
      {
        id: 'private-channel',
        handle: CHANNEL_HANDLE,
        visibility: 'METADATA',
      },
    ]);
    mocks.downloadTwentyFile.mockResolvedValue(Buffer.from('pdf'));
  });

  it('copies the files of WhatsApp messages onto their contact, page after page', async () => {
    mocks.findWhatsappMessageAttachmentsPage
      .mockResolvedValueOnce({
        items: [buildAttachment()],
        hasNextPage: true,
      })
      .mockResolvedValueOnce({
        items: [
          buildAttachment({ cursor: 'cursor-2', label: 'whatsapp-image.jpg' }),
        ],
        hasNextPage: false,
      });

    await expect(
      whatsappBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        pageIndex: 0,
      }),
    ).resolves.toEqual({ status: 'COMPLETED', copiedFileCount: 2 });

    expect(mocks.findWhatsappMessageAttachmentsPage).toHaveBeenNthCalledWith(
      2,
      { importedBefore: IMPORTED_BEFORE, cursor: 'cursor-1' },
    );
    expect(mocks.attachWhatsappFilesToPersons).toHaveBeenCalledWith({
      personIds: ['priya-id'],
      files: [
        {
          sourceKey: 'source-attachment-1',
          filename: 'Proposal.pdf',
          content: Buffer.from('pdf'),
        },
      ],
      deadlineAtMs: expect.any(Number),
    });
  });

  it('skips files of other or private channels and of messages without a contact', async () => {
    mocks.findWhatsappMessageAttachmentsPage.mockResolvedValueOnce({
      items: [
        buildAttachment({ messageChannelIds: ['gmail-channel'] }),
        buildAttachment({ messageChannelIds: ['private-channel'] }),
        buildAttachment({
          participants: [
            { role: 'FROM', handle: '+33622222222' },
            { role: 'TO', handle: CHANNEL_HANDLE },
          ],
        }),
      ],
      hasNextPage: false,
    });

    await expect(
      whatsappBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        pageIndex: 0,
      }),
    ).resolves.toEqual({ status: 'COMPLETED', copiedFileCount: 0 });

    expect(mocks.downloadTwentyFile).not.toHaveBeenCalled();
  });

  it('keeps going when a file cannot be downloaded', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.downloadTwentyFile.mockRejectedValueOnce(new Error('gone'));
    mocks.findWhatsappMessageAttachmentsPage.mockResolvedValueOnce({
      items: [buildAttachment(), buildAttachment({ cursor: 'cursor-2' })],
      hasNextPage: false,
    });

    await expect(
      whatsappBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        pageIndex: 0,
      }),
    ).resolves.toEqual({ status: 'COMPLETED', copiedFileCount: 1 });
  });

  it('continues in a new job from the last copied file once out of time', async () => {
    vi.useFakeTimers();
    mocks.findWhatsappMessageAttachmentsPage.mockResolvedValueOnce({
      items: [buildAttachment(), buildAttachment({ cursor: 'cursor-2' })],
      hasNextPage: true,
    });
    mocks.attachWhatsappFilesToPersons.mockImplementationOnce(async () => {
      vi.advanceTimersByTime(900 * 1000);
    });

    await expect(
      whatsappBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        cursor: 'cursor-0',
        pageIndex: 3,
      }),
    ).resolves.toEqual({ status: 'CONTINUED', copiedFileCount: 1 });

    expect(
      mocks.enqueueWhatsappBackfillPersonFilesJob,
    ).toHaveBeenCalledExactlyOnceWith({
      importedBefore: IMPORTED_BEFORE,
      cursor: 'cursor-1',
      pageIndex: 4,
    });
  });

  it('does nothing without a WhatsApp channel', async () => {
    mocks.listMessageChannels.mockResolvedValue([]);

    await expect(
      whatsappBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        pageIndex: 0,
      }),
    ).resolves.toEqual({ status: 'COMPLETED', copiedFileCount: 0 });

    expect(mocks.findWhatsappMessageAttachmentsPage).not.toHaveBeenCalled();
  });
});
