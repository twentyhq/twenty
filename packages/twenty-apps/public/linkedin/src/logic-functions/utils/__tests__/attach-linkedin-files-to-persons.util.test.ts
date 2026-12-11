import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  uploadMessageAttachment: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  uploadMessageAttachment: mocks.uploadMessageAttachment,
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return { mutation: mocks.mutation };
  }),
}));

const { attachLinkedinFilesToPersons } =
  await import('src/logic-functions/utils/attach-linkedin-files-to-persons.util');

const FILES = [
  { filename: 'Proposal.pdf', content: Buffer.from('pdf') },
  { filename: 'linkedin-image.jpg', content: Buffer.from('jpg') },
];

describe('attachLinkedinFilesToPersons', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.uploadMessageAttachment.mockImplementation(
      async ({ filename }: { filename: string }) => ({
        fileId: `file-${filename}`,
        label: filename,
      }),
    );
    mocks.mutation.mockResolvedValue({ createAttachments: [] });
  });

  it('uploads a copy of each file and attaches it to the person', async () => {
    await attachLinkedinFilesToPersons({
      personIds: ['priya-id'],
      files: FILES,
      deadlineAtMs: Date.now() + 60_000,
    });

    expect(mocks.uploadMessageAttachment).toHaveBeenCalledTimes(2);
    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      createAttachments: {
        __args: {
          data: [
            {
              name: 'Proposal.pdf',
              file: [{ fileId: 'file-Proposal.pdf', label: 'Proposal.pdf' }],
              targetPersonId: 'priya-id',
            },
            {
              name: 'linkedin-image.jpg',
              file: [
                {
                  fileId: 'file-linkedin-image.jpg',
                  label: 'linkedin-image.jpg',
                },
              ],
              targetPersonId: 'priya-id',
            },
          ],
        },
        id: true,
      },
    });
  });

  it('skips a file whose upload fails and keeps the others', async () => {
    mocks.uploadMessageAttachment.mockRejectedValueOnce(new Error('boom'));

    await attachLinkedinFilesToPersons({
      personIds: ['priya-id'],
      files: FILES,
      deadlineAtMs: Date.now() + 60_000,
    });

    expect(
      mocks.mutation.mock.calls[0][0].createAttachments.__args.data,
    ).toEqual([expect.objectContaining({ name: 'linkedin-image.jpg' })]);
  });

  it('does nothing once the job deadline is reached', async () => {
    await attachLinkedinFilesToPersons({
      personIds: ['priya-id'],
      files: FILES,
      deadlineAtMs: Date.now() - 1,
    });

    expect(mocks.uploadMessageAttachment).not.toHaveBeenCalled();
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('does not throw when the attachment records cannot be created', async () => {
    mocks.mutation.mockRejectedValue(new Error('forbidden'));

    await expect(
      attachLinkedinFilesToPersons({
        personIds: ['priya-id'],
        files: FILES,
        deadlineAtMs: Date.now() + 60_000,
      }),
    ).resolves.toBeUndefined();
  });
});
