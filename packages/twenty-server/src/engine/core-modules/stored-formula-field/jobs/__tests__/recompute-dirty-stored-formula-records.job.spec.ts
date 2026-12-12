import { Test } from '@nestjs/testing';

import { STORED_FORMULA_FIELD_RECORDS_PER_RUN } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-records-per-run.constant';
import { RecomputeDirtyStoredFormulaRecordsJob } from 'src/engine/core-modules/stored-formula-field/jobs/recompute-dirty-stored-formula-records.job';
import { StoredFormulaFieldComputationService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-computation.service';
import { StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { StoredFormulaFieldStaleRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-stale-record.service';

const JOB_DATA = { workspaceId: 'workspace', objectMetadataId: 'object' };
const RUN_TOKEN = 'run-token';

const buildRecordIds = (count: number) =>
  Array.from({ length: count }, (_, index) => `record-${index}`);

const runJobPoppingRecords = async ({
  recordCount,
  releaseError,
  hasMoreStaleParentRecords = false,
}: {
  recordCount: number;
  releaseError?: Error;
  hasMoreStaleParentRecords?: boolean;
}) => {
  const calls: string[] = [];
  const dirtyRecordService = {
    acquireRecomputeRun: jest.fn().mockResolvedValue(RUN_TOKEN),
    popDirtyRecordIds: jest.fn().mockResolvedValue(buildRecordIds(recordCount)),
    completeDirtyRecordIds: jest.fn().mockResolvedValue(undefined),
    releaseRecomputeRun: jest.fn().mockImplementation(async () => {
      calls.push('release');

      if (releaseError) {
        throw releaseError;
      }
    }),
    scheduleRecompute: jest.fn().mockImplementation(async () => {
      calls.push('schedule');
    }),
  };
  const computationService = {
    recomputeStoredFormulaFieldsOfRecords: jest
      .fn()
      .mockResolvedValue(undefined),
  };
  const staleRecordService = {
    resolveNextStaleParentRecords: jest
      .fn()
      .mockResolvedValue(hasMoreStaleParentRecords),
  };

  const module = await Test.createTestingModule({
    providers: [
      RecomputeDirtyStoredFormulaRecordsJob,
      {
        provide: StoredFormulaFieldDirtyRecordService,
        useValue: dirtyRecordService,
      },
      {
        provide: StoredFormulaFieldComputationService,
        useValue: computationService,
      },
      {
        provide: StoredFormulaFieldStaleRecordService,
        useValue: staleRecordService,
      },
    ],
  }).compile();

  const handling = module
    .get(RecomputeDirtyStoredFormulaRecordsJob)
    .handle(JOB_DATA);

  return { handling, calls, dirtyRecordService };
};

describe('RecomputeDirtyStoredFormulaRecordsJob', () => {
  it('should queue the next run of a drain at once, once its lock is released', async () => {
    const { handling, calls, dirtyRecordService } = await runJobPoppingRecords({
      recordCount: STORED_FORMULA_FIELD_RECORDS_PER_RUN,
    });

    await handling;

    expect(calls).toEqual(['release', 'schedule']);
    expect(dirtyRecordService.releaseRecomputeRun).toHaveBeenCalledTimes(1);
    expect(dirtyRecordService.releaseRecomputeRun).toHaveBeenCalledWith({
      ...JOB_DATA,
      runToken: RUN_TOKEN,
    });
    expect(dirtyRecordService.scheduleRecompute).toHaveBeenCalledTimes(1);
    expect(dirtyRecordService.scheduleRecompute).toHaveBeenCalledWith({
      ...JOB_DATA,
      shouldRunAtOnce: true,
    });
  });

  it('should still queue the next run when releasing the lock fails', async () => {
    const releaseError = new Error('release failed');
    const { handling, calls, dirtyRecordService } = await runJobPoppingRecords({
      recordCount: STORED_FORMULA_FIELD_RECORDS_PER_RUN,
      releaseError,
    });

    await expect(handling).rejects.toBe(releaseError);
    expect(calls).toEqual(['release', 'schedule']);
    expect(dirtyRecordService.scheduleRecompute).toHaveBeenCalledWith({
      ...JOB_DATA,
      shouldRunAtOnce: true,
    });
  });

  it('should queue no other run once the dirty records are drained', async () => {
    const { handling, calls, dirtyRecordService } = await runJobPoppingRecords({
      recordCount: 3,
    });

    await handling;

    expect(calls).toEqual(['release']);
    expect(dirtyRecordService.scheduleRecompute).not.toHaveBeenCalled();
  });

  it('should queue the next run at once while stale parents still have records to resolve', async () => {
    const { handling, calls, dirtyRecordService } = await runJobPoppingRecords({
      recordCount: 0,
      hasMoreStaleParentRecords: true,
    });

    await handling;

    expect(calls).toEqual(['release', 'schedule']);
    expect(dirtyRecordService.scheduleRecompute).toHaveBeenCalledWith({
      ...JOB_DATA,
      shouldRunAtOnce: true,
    });
  });
});
