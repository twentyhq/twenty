import { FileFolder } from 'twenty-shared/types';

import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { type FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { type FileService } from 'src/engine/core-modules/file/services/file.service';
import { LogicFunctionActionFileInputService } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/services/logic-function-action-file-input.service';

const WORKSPACE_ID = 'workspace-id';

describe('LogicFunctionActionFileInputService', () => {
  const getFileById = jest.fn<Promise<Partial<FileEntity> | null>, []>();
  const signFileByIdUrl = jest.fn(
    async ({ fileId, fileFolder }: { fileId: string; fileFolder: string }) =>
      `https://server/file/${fileFolder}/${fileId}?token=signed`,
  );

  const service = new LogicFunctionActionFileInputService(
    { getFileById } as unknown as FileService,
    { signFileByIdUrl } as unknown as FileUrlService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('describes each file with a signed download URL from its own folder', async () => {
    getFileById
      .mockResolvedValueOnce({
        path: `${FileFolder.Workflow}/app/upload.pdf`,
        mimeType: 'application/pdf',
        size: 1024,
      })
      .mockResolvedValueOnce({
        path: `${FileFolder.FilesField}/app/record.png`,
        mimeType: 'image/png',
        size: 2048,
      });

    expect(
      await service.buildDownloadableFilesOrThrow({
        files: [
          { id: 'file-1', name: 'Contract.pdf' },
          { id: 'file-2', name: 'Logo.png' },
        ],
        workspaceId: WORKSPACE_ID,
      }),
    ).toEqual([
      {
        filename: 'Contract.pdf',
        contentType: 'application/pdf',
        size: 1024,
        downloadUrl: `https://server/file/${FileFolder.Workflow}/file-1?token=signed`,
      },
      {
        filename: 'Logo.png',
        contentType: 'image/png',
        size: 2048,
        downloadUrl: `https://server/file/${FileFolder.FilesField}/file-2?token=signed`,
      },
    ]);
  });

  it('fails when a file is missing or out of the attachable folders', async () => {
    getFileById.mockResolvedValueOnce(null);

    await expect(
      service.buildDownloadableFilesOrThrow({
        files: [{ id: 'file-1', name: 'Contract.pdf' }],
        workspaceId: WORKSPACE_ID,
      }),
    ).rejects.toThrow('File not found: Contract.pdf (file-1)');
    expect(signFileByIdUrl).not.toHaveBeenCalled();
  });
});
