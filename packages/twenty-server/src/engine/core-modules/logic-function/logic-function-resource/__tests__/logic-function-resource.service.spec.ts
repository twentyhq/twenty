import { createHash } from 'crypto';
import { Readable } from 'stream';

import { type FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';

const computeChecksum = (code: string) =>
  createHash('md5').update(code).digest('hex');

describe('LogicFunctionResourceService.getBuiltCode', () => {
  let storedCode: string;
  const readFile = jest.fn(async () =>
    Readable.from([Buffer.from(storedCode)]),
  );
  let service: LogicFunctionResourceService;

  const getBuiltCode = (checksum: string | null, workspaceId = 'workspace') =>
    service.getBuiltCode({
      workspaceId,
      applicationUniversalIdentifier: 'application',
      builtHandlerPath: 'index.mjs',
      checksum,
    });

  beforeEach(() => {
    readFile.mockClear();
    storedCode = 'version 1';
    service = new LogicFunctionResourceService({
      readFile,
    } as unknown as FileStorageService);
  });

  it('reads code matching its checksum once', async () => {
    const checksum = computeChecksum('version 1');

    expect(await getBuiltCode(checksum)).toBe('version 1');
    expect(await getBuiltCode(checksum)).toBe('version 1');
    expect(readFile).toHaveBeenCalledTimes(1);
  });

  it('does not keep code that does not match the checksum yet', async () => {
    const checksum = computeChecksum('version 2');

    expect(await getBuiltCode(checksum)).toBe('version 1');
    storedCode = 'version 2';
    expect(await getBuiltCode(checksum)).toBe('version 2');
  });

  it('always reads code without a checksum', async () => {
    await getBuiltCode(null);
    await getBuiltCode(null);

    expect(readFile).toHaveBeenCalledTimes(2);
  });

  it('does not share code between workspaces', async () => {
    const checksum = computeChecksum('version 1');

    await getBuiltCode(checksum, 'workspace-1');
    await getBuiltCode(checksum, 'workspace-2');

    expect(readFile).toHaveBeenCalledTimes(2);
  });
});
