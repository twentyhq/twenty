import { Test } from '@nestjs/testing';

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

const buildFileDownload = (filename: string) => ({
  filename,
  contentType: 'application/pdf',
  size: 42,
  downloadUrl: `https://server/file/workflow/${filename}?token=token`,
});

describe('LogicFunctionFilesInputService', () => {
  const buildSignedFileDownloads = jest.fn();

  let service: LogicFunctionFilesInputService;

  beforeAll(async () => {
    const testingModule = await Test.createTestingModule({
      providers: [
        LogicFunctionFilesInputService,
        { provide: FileService, useValue: { buildSignedFileDownloads } },
      ],
    }).compile();

    service = testingModule.get(LogicFunctionFilesInputService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should sign each referenced file once and pass its download to the handler', async () => {
    buildSignedFileDownloads.mockResolvedValue({
      fileDownloads: [
        buildFileDownload('proposal.pdf'),
        buildFileDownload('contract.pdf'),
      ],
      missingFileReferences: [],
    });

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

    expect(buildSignedFileDownloads).toHaveBeenCalledTimes(1);
    expect(buildSignedFileDownloads.mock.calls[0][0].fileReferences).toEqual([
      { id: 'file-1', name: 'proposal.pdf' },
      { id: 'file-2', name: 'contract.pdf' },
    ]);
    expect(result).toEqual({
      message: 'Hello',
      attachments: [
        buildFileDownload('proposal.pdf'),
        buildFileDownload('contract.pdf'),
        buildFileDownload('proposal.pdf'),
      ],
    });
  });

  it('should not look files up when no files input is set', async () => {
    const input = { message: 'Hello', attachments: [] };

    const result = await service.resolveFilesInputs({
      input,
      inputSchema: INPUT_SCHEMA,
      workspaceId: WORKSPACE_ID,
    });

    expect(buildSignedFileDownloads).not.toHaveBeenCalled();
    expect(result).toEqual(input);
  });

  it('should throw when a referenced file does not exist', async () => {
    buildSignedFileDownloads.mockResolvedValue({
      fileDownloads: [],
      missingFileReferences: [{ id: 'missing-id', name: 'gone.pdf' }],
    });

    await expect(
      service.resolveFilesInputs({
        input: { attachments: [{ id: 'missing-id', name: 'gone.pdf' }] },
        inputSchema: INPUT_SCHEMA,
        workspaceId: WORKSPACE_ID,
      }),
    ).rejects.toThrow(LogicFunctionException);
  });
});
