import { FileFolder } from 'twenty-shared/types';

import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { type FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { type FileRemoteContentService } from 'src/engine/core-modules/file/file-remote-content/services/file-remote-content.service';
import { type FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { type JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const FILE_REFERENCES = [
  { id: 'file-1', name: 'deck.pdf' },
  { id: 'file-2', name: 'photo.png' },
];

describe('FileService', () => {
  const findFiles = jest.fn();
  const signFileByIdUrl = jest.fn();

  const service = new FileService(
    {} as JwtWrapperService,
    {} as FileStorageService,
    {} as TwentyConfigService,
    {} as FileRemoteContentService,
    { signFileByIdUrl } as unknown as FileUrlService,
    { find: findFiles } as unknown as WorkspaceScopedRepository<FileEntity>,
    {} as WorkspaceScopedRepository<ApplicationEntity>,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    signFileByIdUrl.mockImplementation(
      async ({ fileId, fileFolder }: { fileId: string; fileFolder: string }) =>
        `https://twenty.example/file/${fileFolder}/${fileId}?token=signed`,
    );
  });

  describe('buildSignedFileDownloads', () => {
    it('should sign each file in its own folder, in the order requested', async () => {
      findFiles.mockResolvedValue([
        {
          id: 'file-2',
          path: 'files-field/photo.png',
          mimeType: 'image/png',
          size: 2048,
        },
        {
          id: 'file-1',
          path: 'workflow/deck.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
      ]);

      await expect(
        service.buildSignedFileDownloads({
          fileReferences: FILE_REFERENCES,
          workspaceId: 'workspace-1',
          allowedFileFolders: [FileFolder.Workflow, FileFolder.FilesField],
        }),
      ).resolves.toEqual({
        fileDownloads: [
          {
            filename: 'deck.pdf',
            contentType: 'application/pdf',
            size: 1024,
            downloadUrl:
              'https://twenty.example/file/workflow/file-1?token=signed',
          },
          {
            filename: 'photo.png',
            contentType: 'image/png',
            size: 2048,
            downloadUrl:
              'https://twenty.example/file/files-field/file-2?token=signed',
          },
        ],
        missingFileReferences: [],
      });
      expect(findFiles).toHaveBeenCalledTimes(1);
    });

    it('should report files outside the allowed folders as missing, without signing', async () => {
      findFiles.mockResolvedValue([
        {
          id: 'file-1',
          path: 'email-attachment/deck.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        {
          id: 'file-2',
          path: 'workflow/photo.png',
          mimeType: 'image/png',
          size: 2048,
        },
      ]);

      await expect(
        service.buildSignedFileDownloads({
          fileReferences: FILE_REFERENCES,
          workspaceId: 'workspace-1',
          allowedFileFolders: [FileFolder.EmailAttachment],
        }),
      ).resolves.toEqual({
        fileDownloads: [],
        missingFileReferences: [FILE_REFERENCES[1]],
      });
      expect(signFileByIdUrl).not.toHaveBeenCalled();
    });
  });
});
