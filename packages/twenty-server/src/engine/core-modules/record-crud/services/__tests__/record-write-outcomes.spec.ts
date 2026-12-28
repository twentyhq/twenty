import { type CommonMergeManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-merge-many-query-runner.service';
import { type CommonUpdateOneQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-update-one-query-runner.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { MergeManyRecordsService } from 'src/engine/core-modules/record-crud/services/merge-many-records.service';
import { UpdateRecordService } from 'src/engine/core-modules/record-crud/services/update-record.service';
import { getRecordDisplayName } from 'src/engine/core-modules/record-crud/utils/get-record-display-name.util';
import {
  TwentyOrmException,
  TwentyOrmExceptionCode,
} from 'src/engine/twenty-orm/exceptions/twenty-orm.exception';

jest.mock(
  'src/engine/core-modules/record-crud/utils/get-record-display-name.util',
);

const RECORD_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const AUTH_CONTEXT = { workspace: {} } as WorkspaceAuthContext;
const UPDATE = {
  objectName: 'company',
  objectRecordId: RECORD_ID,
  objectRecord: { name: 'Demo' },
  authContext: AUTH_CONTEXT,
  slimResponse: true,
};

const buildContext = jest.fn().mockResolvedValue({
  flatObjectMetadata: { nameSingular: 'company', fieldIds: [] },
  selectedFields: {},
  queryRunnerContext: {},
});
const contextBuilder = {
  build: buildContext,
} as unknown as CommonApiContextBuilderService;

describe('UpdateRecordService', () => {
  const execute = jest.fn();
  const service = new UpdateRecordService(
    { execute } as unknown as CommonUpdateOneQueryRunnerService,
    contextBuilder,
  );

  it('reports an empty update without dispatching a write', async () => {
    await expect(
      service.execute({ ...UPDATE, objectRecord: {} }),
    ).resolves.toMatchObject({
      success: true,
      message: expect.stringContaining('Zero changes'),
    });
    expect(execute).not.toHaveBeenCalled();
  });

  it('does not suggest that a write occurred on a pre-dispatch timeout', async () => {
    buildContext.mockRejectedValueOnce(
      new TwentyOrmException(
        'Query read timeout',
        TwentyOrmExceptionCode.QUERY_READ_TIMEOUT,
      ),
    );

    await expect(service.execute(UPDATE)).resolves.toMatchObject({
      success: false,
      message: expect.stringContaining('did not run'),
    });
    expect(execute).not.toHaveBeenCalled();
  });

  it.each([
    new TwentyOrmException(
      'Interrupted',
      TwentyOrmExceptionCode.QUERY_READ_TIMEOUT,
    ),
    new TwentyOrmException(
      'Disconnected',
      TwentyOrmExceptionCode.TRANSIENT_DATABASE_ERROR,
    ),
    new Error('Request timed out'),
  ])(
    'marks $message after dispatch as unknown without retrying',
    async (error) => {
      execute.mockRejectedValueOnce(error);

      await expect(service.execute(UPDATE)).resolves.toMatchObject({
        success: false,
        message: expect.stringContaining('Do not resend'),
        error: expect.stringContaining('may have taken effect'),
      });
      expect(execute).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    TwentyOrmExceptionCode.INVALID_INPUT,
    TwentyOrmExceptionCode.METHOD_NOT_ALLOWED,
  ])('preserves a known rejection for %s', async (code) => {
    execute.mockRejectedValueOnce(
      new TwentyOrmException('Invalid field: timeout', code),
    );

    await expect(service.execute(UPDATE)).resolves.toMatchObject({
      success: false,
      error: 'Invalid field: timeout',
    });
  });

  it('keeps the confirmed ID if formatting the display name fails', async () => {
    execute.mockResolvedValueOnce({ results: { id: RECORD_ID } });
    jest.mocked(getRecordDisplayName).mockImplementationOnce(() => {
      throw new Error('Missing display metadata');
    });

    await expect(service.execute(UPDATE)).resolves.toMatchObject({
      success: true,
      message: expect.stringContaining('Do not repeat'),
      result: { id: RECORD_ID },
    });
    expect(execute).toHaveBeenCalledTimes(1);
  });
});

describe('MergeManyRecordsService', () => {
  it.each([true, false])(
    'reports the merge outcome for dryRun=%s',
    async (dryRun) => {
      const merged = { id: RECORD_ID, name: 'Demo' };
      const execute = jest.fn().mockResolvedValue({ results: merged });
      const service = new MergeManyRecordsService(
        { execute } as unknown as CommonMergeManyQueryRunnerService,
        contextBuilder,
      );

      await expect(
        service.execute({
          objectName: 'company',
          ids: ['duplicate', RECORD_ID],
          conflictPriorityIndex: 1,
          dryRun,
          authContext: AUTH_CONTEXT,
        }),
      ).resolves.toMatchObject({
        success: true,
        message: expect.stringContaining(
          dryRun ? 'Preview only. Zero records changed.' : 'Merged 2 records',
        ),
        result: dryRun ? { ...merged, deletedAt: null } : merged,
      });
      expect(execute).toHaveBeenCalledTimes(1);
      expect(execute).toHaveBeenCalledWith(
        expect.objectContaining({ dryRun }),
        expect.anything(),
      );
    },
  );
});
