import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { RECOMPUTE_DIRTY_STORED_FORMULA_RECORDS_JOB_NAME } from 'src/engine/core-modules/stored-formula-field/constants/recompute-dirty-stored-formula-records-job-name.constant';
import { STORED_FORMULA_FIELD_RECORDS_PER_RUN } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-records-per-run.constant';
import { StoredFormulaFieldComputationService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-computation.service';
import { StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { StoredFormulaFieldStaleRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-stale-record.service';
import { type RecomputeDirtyStoredFormulaRecordsJobData } from 'src/engine/core-modules/stored-formula-field/types/recompute-dirty-stored-formula-records-job-data.type';

@Processor(MessageQueue.storedFormulaFieldQueue)
export class RecomputeDirtyStoredFormulaRecordsJob {
  constructor(
    private readonly storedFormulaFieldComputationService: StoredFormulaFieldComputationService,
    private readonly storedFormulaFieldDirtyRecordService: StoredFormulaFieldDirtyRecordService,
    private readonly storedFormulaFieldStaleRecordService: StoredFormulaFieldStaleRecordService,
  ) {}

  @Process(RECOMPUTE_DIRTY_STORED_FORMULA_RECORDS_JOB_NAME)
  async handle(
    jobData: RecomputeDirtyStoredFormulaRecordsJobData,
  ): Promise<void> {
    const runToken =
      await this.storedFormulaFieldDirtyRecordService.acquireRecomputeRun(
        jobData,
      );

    if (!isDefined(runToken)) {
      await this.storedFormulaFieldDirtyRecordService.scheduleRecompute(
        jobData,
      );

      return;
    }

    let hasMoreDirtyRecords = false;

    try {
      hasMoreDirtyRecords = await this.recomputeNextDirtyRecords(jobData);
    } finally {
      try {
        await this.storedFormulaFieldDirtyRecordService.releaseRecomputeRun({
          ...jobData,
          runToken,
        });
      } finally {
        // After the release, so the next run does not find the lock held; also when the release fails
        if (hasMoreDirtyRecords) {
          await this.storedFormulaFieldDirtyRecordService.scheduleRecompute({
            ...jobData,
            shouldRunAtOnce: true,
          });
        }
      }
    }
  }

  private async recomputeNextDirtyRecords(
    jobData: RecomputeDirtyStoredFormulaRecordsJobData,
  ): Promise<boolean> {
    try {
      const hasMoreStaleParentRecords =
        await this.storedFormulaFieldStaleRecordService.resolveNextStaleParentRecords(
          jobData,
        );
      const recordIds =
        await this.storedFormulaFieldDirtyRecordService.popDirtyRecordIds({
          ...jobData,
          size: STORED_FORMULA_FIELD_RECORDS_PER_RUN,
        });

      if (!isNonEmptyArray(recordIds)) {
        return hasMoreStaleParentRecords;
      }

      await this.storedFormulaFieldComputationService.recomputeStoredFormulaFieldsOfRecords(
        {
          ...jobData,
          recordIds,
        },
      );

      await this.storedFormulaFieldDirtyRecordService.completeDirtyRecordIds({
        ...jobData,
        recordIds,
      });

      return (
        hasMoreStaleParentRecords ||
        recordIds.length === STORED_FORMULA_FIELD_RECORDS_PER_RUN
      );
    } catch (error) {
      // The ids stay in the processing set, and the parents in the draining set, for the next run
      await this.storedFormulaFieldDirtyRecordService.scheduleRecompute(
        jobData,
      );

      throw error;
    }
  }
}
