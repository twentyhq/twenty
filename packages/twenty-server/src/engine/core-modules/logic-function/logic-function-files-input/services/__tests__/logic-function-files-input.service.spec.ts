import { Test, type TestingModule } from '@nestjs/testing';

import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { LogicFunctionFilesInputService } from 'src/engine/core-modules/logic-function/logic-function-files-input/services/logic-function-files-input.service';
import { LogicFunctionException } from 'src/engine/metadata-modules/logic-function/logic-function.exception';

const WORKSPACE_ID = 'workspace-id';

const INPUT_SCHEMA = [
  {
    type: 'object' as const,
    properties: {
      message: { type: 'string' as const },
      attachments: { type: 'files' as const },
    },
  },
];

const buildFile = (id: string) => ({
  id,
  path: `workflow/${id}.pdf`,
  mimeType: 'application/pdf',
  size: 42,
});

describe('LogicFunctionFilesInputService', () => {
  let service: LogicFunctionFilesInputService;
  let getFilesByIds: jest.Mock;

  beforeEach(async () => {
    getFilesByIds = jest.fn();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LogicFunctionFilesInputService,
        { provide: FileService, useValue: { getFilesByIds } },
        {
          provide: FileUrlService,
          useValue: {
            signFileByIdUrl: jest.fn(
              async ({ fileId, fileFolder }) =>
                `https://server/file/${fileFolder}/${fileId}?token=token`,
            ),
          },
        },
      ],
    }).compile();

    service = module.get(LogicFunctionFilesInputService);
  });

  it('should load every referenced file in one query and expose signed urls', async () => {
    getFilesByIds.mockResolvedValue([buildFile('file-1'), buildFile('file-2')]);

    const result = await service.resolveFilesInputs({
      input: {
        message: 'Hello',
        attachments: [
          { id: 'file-1', name: 'proposal.pdf' },
          [{ fileId: 'file-2', label: 'contract.pdf' }],
          { id: 'file-1', name: 'proposal.pdf' },
        ],
      },
      inputSchema: INPUT_SCHEMA,
      workspaceId: WORKSPACE_ID,
    });

    expect(getFilesByIds).toHaveBeenCalledTimes(1);
    expect(getFilesByIds.mock.calls[0][0].fileIds).toEqual([
      'file-1',
      'file-2',
    ]);
    expect(result).toEqual({
      message: 'Hello',
      attachments: [
        {
          id: 'file-1',
          name: 'proposal.pdf',
          mimeType: 'application/pdf',
          size: 42,
          url: 'https://server/file/workflow/file-1?token=token',
        },
        expect.objectContaining({ id: 'file-2', name: 'contract.pdf' }),
        expect.objectContaining({ id: 'file-1' }),
      ],
    });
  });

  it('should not query files when no files input is set', async () => {
    const input = { message: 'Hello', attachments: [] };

    const result = await service.resolveFilesInputs({
      input,
      inputSchema: INPUT_SCHEMA,
      workspaceId: WORKSPACE_ID,
    });

    expect(getFilesByIds).not.toHaveBeenCalled();
    expect(result).toEqual(input);
  });

  it('should throw when a referenced file does not exist', async () => {
    getFilesByIds.mockResolvedValue([]);

    await expect(
      service.resolveFilesInputs({
        input: { attachments: [{ id: 'missing-id', name: 'gone.pdf' }] },
        inputSchema: INPUT_SCHEMA,
        workspaceId: WORKSPACE_ID,
      }),
    ).rejects.toThrow(LogicFunctionException);
  });
});
