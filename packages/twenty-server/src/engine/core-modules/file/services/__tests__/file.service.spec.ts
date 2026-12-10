import { Test } from '@nestjs/testing';

import { FileFolder } from 'twenty-shared/types';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileRemoteContentService } from 'src/engine/core-modules/file/file-remote-content/services/file-remote-content.service';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { getWorkspaceScopedRepositoryToken } from 'src/engine/twenty-orm/workspace-scoped-repository/get-workspace-scoped-repository-token.util';

const FILE_REFERENCES = [
  { id: 'file-1', name: 'deck.pdf' },
  { id: 'file-2', name: 'photo.png' },
];

describe('FileService', () => {
  const findFiles = jest.fn();
  const signFileByIdUrl = jest.fn();

  let service: FileService;

  beforeAll(async () => {
    const testingModule = await Test.createTestingModule({
      providers: [
        FileService,
        { provide: JwtWrapperService, useValue: {} },
        { provide: FileStorageService, useValue: {} },
        { provide: TwentyConfigService, useValue: {} },
        { provide: FileRemoteContentService, useValue: {} },
        { provide: FileUrlService, useValue: { signFileByIdUrl } },
        {
          provide: getWorkspaceScopedRepositoryToken(FileEntity),
          useValue: { find: findFiles },
        },
        {
          provide: getWorkspaceScopedRepositoryToken(ApplicationEntity),
          useValue: {},
        },
      ],
    }).compile();

    service = testingModule.get(FileService);
  });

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
