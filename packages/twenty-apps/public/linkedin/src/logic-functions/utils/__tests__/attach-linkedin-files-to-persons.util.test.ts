import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildPersonFileAttachmentId } from 'src/logic-functions/utils/build-person-file-attachment-id.util';

const mocks = vi.hoisted(() => ({
  uploadMessageAttachment: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  uploadMessageAttachment: mocks.uploadMessageAttachment,
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(function () {
    return { query: mocks.query, mutation: mocks.mutation };
  }),
}));

const { attachLinkedinFilesToPersons } =
  await import('src/logic-functions/utils/attach-linkedin-files-to-persons.util');

const FILES = [
  {
    sourceKey: 'acc_1:message-1:file-1',
    filename: 'Proposal.pdf',
    content: Buffer.from('pdf'),
  },
  {
    sourceKey: 'acc_1:message-1:file-2',
    filename: 'linkedin-image.jpg',
    content: Buffer.from('jpg'),
  },
];

const PROPOSAL_ATTACHMENT_ID = await buildPersonFileAttachmentId({
  sourceKey: 'acc_1:message-1:file-1',
  personId: 'priya-id',
});

const IMAGE_ATTACHMENT_ID = await buildPersonFileAttachmentId({
  sourceKey: 'acc_1:message-1:file-2',
  personId: 'priya-id',
});

const attach = (deadlineAtMs = Date.now() + 60_000) =>
  attachLinkedinFilesToPersons({
    personIds: ['priya-id'],
    files: FILES,
    deadlineAtMs,
  });

const createdAttachments = () =>
  mocks.mutation.mock.calls[0][0].createAttachments.__args.data;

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
    mocks.query.mockResolvedValue({ attachments: { edges: [] } });
    mocks.mutation.mockResolvedValue({ createAttachments: [] });
  });

  it('uploads a copy of each file and attaches it to the person under a stable id', async () => {
    await attach();

    expect(mocks.uploadMessageAttachment).toHaveBeenCalledTimes(2);
    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      createAttachments: {
        __args: {
          data: [
            {
              id: PROPOSAL_ATTACHMENT_ID,
              name: 'Proposal.pdf',
              file: [{ fileId: 'file-Proposal.pdf', label: 'Proposal.pdf' }],
              targetPersonId: 'priya-id',
            },
            {
              id: IMAGE_ATTACHMENT_ID,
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
          upsert: true,
        },
        id: true,
      },
    });
  });

  it('builds valid, distinct ids per file and per person', async () => {
    const otherPersonId = await buildPersonFileAttachmentId({
      sourceKey: 'acc_1:message-1:file-1',
      personId: 'sam-id',
    });

    expect(PROPOSAL_ATTACHMENT_ID).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(
      new Set([PROPOSAL_ATTACHMENT_ID, IMAGE_ATTACHMENT_ID, otherPersonId])
        .size,
    ).toBe(3);
  });

  it('skips the files already copied onto the person', async () => {
    mocks.query.mockResolvedValue({
      attachments: { edges: [{ node: { id: PROPOSAL_ATTACHMENT_ID } }] },
    });

    await attach();

    expect(mocks.uploadMessageAttachment).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ filename: 'linkedin-image.jpg' }),
    );
    expect(createdAttachments()).toEqual([
      expect.objectContaining({ id: IMAGE_ATTACHMENT_ID }),
    ]);
  });

  it('skips a file whose upload fails and keeps the others', async () => {
    mocks.uploadMessageAttachment.mockRejectedValueOnce(new Error('boom'));

    await attach();

    expect(createdAttachments()).toEqual([
      expect.objectContaining({ name: 'linkedin-image.jpg' }),
    ]);
  });

  it('does nothing once the job deadline is reached', async () => {
    await attach(Date.now() - 1);

    expect(mocks.query).not.toHaveBeenCalled();
    expect(mocks.uploadMessageAttachment).not.toHaveBeenCalled();
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('does not throw when the attachment records cannot be created', async () => {
    mocks.mutation.mockRejectedValue(new Error('forbidden'));

    await expect(attach()).resolves.toBeUndefined();
  });
});
