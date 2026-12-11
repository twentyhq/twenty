import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type LinkedinMessageAttachmentRecord } from 'src/logic-functions/utils/find-linkedin-message-attachments-page.util';

const mocks = vi.hoisted(() => ({
  listMessageChannels: vi.fn(),
  findLinkedinMessageAttachmentsPage: vi.fn(),
  downloadTwentyFile: vi.fn(),
  attachLinkedinFilesToPersons: vi.fn(),
  enqueueLinkedinBackfillPersonFilesJob: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listMessageChannels: mocks.listMessageChannels,
}));

vi.mock(
  'src/logic-functions/utils/find-linkedin-message-attachments-page.util',
  () => ({
    findLinkedinMessageAttachmentsPage:
      mocks.findLinkedinMessageAttachmentsPage,
  }),
);

vi.mock('src/logic-functions/utils/download-twenty-file.util', () => ({
  downloadTwentyFile: mocks.downloadTwentyFile,
}));

vi.mock(
  'src/logic-functions/utils/attach-linkedin-files-to-persons.util',
  () => ({
    attachLinkedinFilesToPersons: mocks.attachLinkedinFilesToPersons,
  }),
);

vi.mock(
  'src/logic-functions/utils/enqueue-linkedin-backfill-person-files-job.util',
  () => ({
    enqueueLinkedinBackfillPersonFilesJob:
      mocks.enqueueLinkedinBackfillPersonFilesJob,
  }),
);

const { linkedinBackfillPersonFilesHandler } =
  await import('src/logic-functions/linkedin-backfill-person-files');

const CHANNEL_HANDLE = 'https://www.linkedin.com/in/me';
const IMPORTED_BEFORE = '2026-12-11T16:00:00.000Z';

const buildAttachment = (
  overrides: Partial<LinkedinMessageAttachmentRecord> = {},
): LinkedinMessageAttachmentRecord => ({
  id: 'source-attachment-1',
  cursor: 'cursor-1',
  label: 'Proposal.pdf',
  url: 'https://twenty.example/files/proposal.pdf',
  messageChannelIds: ['linkedin-channel'],
  participants: [
    {
      role: 'FROM',
      handle: 'https://www.linkedin.com/in/priya',
      personId: 'priya-id',
    },
    { role: 'TO', handle: CHANNEL_HANDLE },
  ],
  ...overrides,
});

describe('linkedinBackfillPersonFilesHandler', () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    mocks.listMessageChannels.mockResolvedValue([
      {
        id: 'linkedin-channel',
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

  it('copies the files of LinkedIn messages onto their contact, page after page', async () => {
    mocks.findLinkedinMessageAttachmentsPage
      .mockResolvedValueOnce({
        items: [buildAttachment()],
        hasNextPage: true,
      })
      .mockResolvedValueOnce({
        items: [
          buildAttachment({ cursor: 'cursor-2', label: 'linkedin-image.jpg' }),
        ],
        hasNextPage: false,
      });

    await expect(
      linkedinBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        pageIndex: 0,
      }),
    ).resolves.toEqual({ status: 'COMPLETED', copiedFileCount: 2 });

    expect(mocks.findLinkedinMessageAttachmentsPage).toHaveBeenNthCalledWith(
      2,
      { importedBefore: IMPORTED_BEFORE, cursor: 'cursor-1' },
    );
    expect(mocks.attachLinkedinFilesToPersons).toHaveBeenCalledWith({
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
    mocks.findLinkedinMessageAttachmentsPage.mockResolvedValueOnce({
      items: [
        buildAttachment({ messageChannelIds: ['gmail-channel'] }),
        buildAttachment({ messageChannelIds: ['private-channel'] }),
        buildAttachment({
          participants: [
            { role: 'FROM', handle: 'https://www.linkedin.com/in/priya' },
            { role: 'TO', handle: CHANNEL_HANDLE },
          ],
        }),
      ],
      hasNextPage: false,
    });

    await expect(
      linkedinBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        pageIndex: 0,
      }),
    ).resolves.toEqual({ status: 'COMPLETED', copiedFileCount: 0 });

    expect(mocks.downloadTwentyFile).not.toHaveBeenCalled();
  });

  it('keeps going when a file cannot be downloaded', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.downloadTwentyFile.mockRejectedValueOnce(new Error('gone'));
    mocks.findLinkedinMessageAttachmentsPage.mockResolvedValueOnce({
      items: [buildAttachment(), buildAttachment({ cursor: 'cursor-2' })],
      hasNextPage: false,
    });

    await expect(
      linkedinBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        pageIndex: 0,
      }),
    ).resolves.toEqual({ status: 'COMPLETED', copiedFileCount: 1 });
  });

  it('continues in a new job from the last copied file once out of time', async () => {
    vi.useFakeTimers();
    mocks.findLinkedinMessageAttachmentsPage.mockResolvedValueOnce({
      items: [buildAttachment(), buildAttachment({ cursor: 'cursor-2' })],
      hasNextPage: true,
    });
    mocks.attachLinkedinFilesToPersons.mockImplementationOnce(async () => {
      vi.advanceTimersByTime(900 * 1000);
    });

    await expect(
      linkedinBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        cursor: 'cursor-0',
        pageIndex: 3,
      }),
    ).resolves.toEqual({ status: 'CONTINUED', copiedFileCount: 1 });

    expect(
      mocks.enqueueLinkedinBackfillPersonFilesJob,
    ).toHaveBeenCalledExactlyOnceWith({
      importedBefore: IMPORTED_BEFORE,
      cursor: 'cursor-1',
      pageIndex: 4,
    });
  });

  it('does nothing without a LinkedIn channel', async () => {
    mocks.listMessageChannels.mockResolvedValue([]);

    await expect(
      linkedinBackfillPersonFilesHandler({
        importedBefore: IMPORTED_BEFORE,
        pageIndex: 0,
      }),
    ).resolves.toEqual({ status: 'COMPLETED', copiedFileCount: 0 });

    expect(mocks.findLinkedinMessageAttachmentsPage).not.toHaveBeenCalled();
  });
});
