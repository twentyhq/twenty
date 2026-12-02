import { STORED_FORMULA_FIELD_RECORDS_PER_RUN } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-records-per-run.constant';
import { RecomputeDirtyStoredFormulaRecordsJob } from 'src/engine/core-modules/stored-formula-field/jobs/recompute-dirty-stored-formula-records.job';
import { type StoredFormulaFieldComputationService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-computation.service';
import { type StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';

const JOB_DATA = { workspaceId: 'workspace', objectMetadataId: 'object' };

const runJobPoppingRecords = async (recordCount: number) => {
  const calls: string[] = [];
  const dirtyRecordService = {
    acquireRecomputeRun: jest.fn(async () => 'run-token'),
    popDirtyRecordIds: jest.fn(async () =>
      Array.from({ length: recordCount }, (_, index) => `record-${index}`),
    ),
    completeDirtyRecordIds: jest.fn(async () => undefined),
    releaseRecomputeRun: jest.fn(async () => {
      calls.push('release');
    }),
    scheduleRecompute: jest.fn(
      async ({ shouldRunAtOnce }: { shouldRunAtOnce?: boolean }) => {
        calls.push(shouldRunAtOnce ? 'schedule at once' : 'schedule');
      },
    ),
  };
  const computationService = {
    recomputeStoredFormulaFieldsOfRecords: jest.fn(async () => undefined),
  };

  await new RecomputeDirtyStoredFormulaRecordsJob(
    computationService as unknown as StoredFormulaFieldComputationService,
    dirtyRecordService as unknown as StoredFormulaFieldDirtyRecordService,
  ).handle(JOB_DATA);

  return calls;
};

describe('RecomputeDirtyStoredFormulaRecordsJob', () => {
  it('should queue the next run of a drain at once, once its lock is released', async () => {
    expect(
      await runJobPoppingRecords(STORED_FORMULA_FIELD_RECORDS_PER_RUN),
    ).toEqual(['release', 'schedule at once']);
  });

  it('should queue no other run once the dirty records are drained', async () => {
    expect(await runJobPoppingRecords(3)).toEqual(['release']);
  });
});
