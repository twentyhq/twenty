import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FileFolder } from 'twenty-shared/types';

import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { FilesFieldService } from 'src/engine/core-modules/file/files-field/services/files-field.service';
import { MessageChannelException } from 'src/engine/metadata-modules/message-channel/message-channel.exception';
import { ApplicationMessageSendAttachmentsService } from 'src/engine/metadata-modules/message-channel/services/application-message-send-attachments.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const ATTACHMENTS = [
  { id: 'file-1', name: 'deck.pdf' },
  { id: 'file-2', name: 'photo.png' },
];

describe('ApplicationMessageSendAttachmentsService', () => {
  const buildSignedFileDownloads = jest.fn();
  const copyFileIntoFilesField = jest.fn();
  const deleteFilesFieldFile = jest.fn();
  const executeInWorkspaceContext = jest.fn();

  let service: ApplicationMessageSendAttachmentsService;

  beforeAll(async () => {
    const testingModule = await Test.createTestingModule({
      providers: [
        ApplicationMessageSendAttachmentsService,
        { provide: FileService, useValue: { buildSignedFileDownloads } },
        {
          provide: FilesFieldService,
          useValue: { copyFileIntoFilesField, deleteFilesFieldFile },
        },
        {
          provide: WorkspaceOrmManager,
          useValue: { executeInWorkspaceContext },
        },
      ],
    }).compile();

    service = testingModule.get(ApplicationMessageSendAttachmentsService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('buildAttachmentsToSendOrThrow', () => {
    it('should return the signed downloads of the email attachment uploads', async () => {
      const fileDownloads = [
        {
          filename: 'deck.pdf',
          contentType: 'application/pdf',
          size: 1024,
          downloadUrl:
            'https://twenty.example/file/email-attachment/file-1?token=signed',
        },
      ];

      buildSignedFileDownloads.mockResolvedValue({
        fileDownloads,
        missingFileReferences: [],
      });

      await expect(
        service.buildAttachmentsToSendOrThrow({
          attachments: ATTACHMENTS,
          workspaceId: 'workspace-1',
        }),
      ).resolves.toEqual(fileDownloads);

      expect(buildSignedFileDownloads).toHaveBeenCalledWith({
        fileReferences: ATTACHMENTS,
        workspaceId: 'workspace-1',
        allowedFileFolders: [FileFolder.EmailAttachment],
      });
    });

    it('should send nothing when there are no attachments', async () => {
      await expect(
        service.buildAttachmentsToSendOrThrow({
          attachments: [],
          workspaceId: 'workspace-1',
        }),
      ).resolves.toEqual([]);
      expect(buildSignedFileDownloads).not.toHaveBeenCalled();
    });

    it('should refuse a file that is not a completed email attachment upload', async () => {
      buildSignedFileDownloads.mockResolvedValue({
        fileDownloads: [],
        missingFileReferences: [ATTACHMENTS[1]],
      });

      await expect(
        service.buildAttachmentsToSendOrThrow({
          attachments: ATTACHMENTS,
          workspaceId: 'workspace-1',
        }),
      ).rejects.toThrow('Attachment file(s) not found: photo.png (file-2)');
    });

    it('should reject a file sent twice in the same message', async () => {
      await expect(
        service.buildAttachmentsToSendOrThrow({
          attachments: [ATTACHMENTS[0], ATTACHMENTS[0]],
          workspaceId: 'workspace-1',
        }),
      ).rejects.toThrow(MessageChannelException);
      expect(buildSignedFileDownloads).not.toHaveBeenCalled();
    });
  });

  describe('copyIntoAttachmentFileFieldOrThrow', () => {
    it('should copy each file into the attachment file field', async () => {
      copyFileIntoFilesField
        .mockResolvedValueOnce({ id: 'copy-1' })
        .mockResolvedValueOnce({ id: 'copy-2' });

      await expect(
        service.copyIntoAttachmentFileFieldOrThrow({
          attachments: ATTACHMENTS,
          workspaceId: 'workspace-1',
        }),
      ).resolves.toEqual([
        { fileId: 'copy-1', label: 'deck.pdf' },
        { fileId: 'copy-2', label: 'photo.png' },
      ]);

      expect(copyFileIntoFilesField).toHaveBeenCalledWith({
        fileId: 'file-1',
        workspaceId: 'workspace-1',
        fieldMetadataUniversalIdentifier:
          STANDARD_OBJECTS.attachment.fields.file.universalIdentifier,
        shouldAssertStorageStock: false,
      });
    });

    it('should delete the successful copies and throw when a copy fails', async () => {
      copyFileIntoFilesField
        .mockResolvedValueOnce({ id: 'copy-1' })
        .mockRejectedValueOnce(new Error('Storage unavailable'));
      await expect(
        service.copyIntoAttachmentFileFieldOrThrow({
          attachments: ATTACHMENTS,
          workspaceId: 'workspace-1',
        }),
      ).rejects.toThrow(/photo\.png \(Error: Storage unavailable\)/);

      expect(deleteFilesFieldFile).toHaveBeenCalledTimes(1);
      expect(deleteFilesFieldFile).toHaveBeenCalledWith({
        fileId: 'copy-1',
        workspaceId: 'workspace-1',
      });
    });
  });

  describe('deleteUnreferencedCopies', () => {
    it('should delete only the copies no attachment record references', async () => {
      executeInWorkspaceContext.mockResolvedValue([
        { file: [{ fileId: 'copy-1', label: 'deck.pdf', extension: 'pdf' }] },
      ]);

      await service.deleteUnreferencedCopies({
        copiedAttachments: [
          { fileId: 'copy-1', label: 'deck.pdf' },
          { fileId: 'copy-2', label: 'photo.png' },
        ],
        workspaceId: 'workspace-1',
        messageChannelId: 'channel-1',
        messageExternalId: 'message-external-1',
      });

      expect(deleteFilesFieldFile).toHaveBeenCalledTimes(1);
      expect(deleteFilesFieldFile).toHaveBeenCalledWith({
        fileId: 'copy-2',
        workspaceId: 'workspace-1',
      });
    });

    it('should warn about each copy it fails to delete without throwing', async () => {
      const warn = jest
        .spyOn(Logger.prototype, 'warn')
        .mockImplementation(() => undefined);

      executeInWorkspaceContext.mockResolvedValue([]);
      deleteFilesFieldFile
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('Storage unavailable'));

      await expect(
        service.deleteUnreferencedCopies({
          copiedAttachments: [
            { fileId: 'copy-1', label: 'deck.pdf' },
            { fileId: 'copy-2', label: 'photo.png' },
          ],
          workspaceId: 'workspace-1',
          messageChannelId: 'channel-1',
          messageExternalId: 'message-external-1',
        }),
      ).resolves.toBeUndefined();

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('copy-2 in workspace workspace-1'),
      );

      warn.mockRestore();
    });

    it('should keep every copy when looking up the attachments fails', async () => {
      executeInWorkspaceContext.mockRejectedValue(
        new Error('Database unavailable'),
      );

      await expect(
        service.deleteUnreferencedCopies({
          copiedAttachments: [{ fileId: 'copy-1', label: 'deck.pdf' }],
          workspaceId: 'workspace-1',
          messageChannelId: 'channel-1',
          messageExternalId: 'message-external-1',
        }),
      ).resolves.toBeUndefined();

      expect(deleteFilesFieldFile).not.toHaveBeenCalled();
    });
  });
});
