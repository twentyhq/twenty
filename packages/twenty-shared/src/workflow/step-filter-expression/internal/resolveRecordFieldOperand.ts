import { type StepFilterConversionMode } from '@/workflow/types/StepFilterConversionMode';
import { CustomError } from '@/utils/errors/CustomError';
import { resolveKnownRecordFieldOperand } from '@/workflow/step-filter-expression/internal/resolveKnownRecordFieldOperand';
import { type StepFilterOperand } from '@/workflow/step-filter-expression/internal/StepFilterOperand';
import { type StepFilterRecordFieldRead } from '@/workflow/step-filter-expression/internal/StepFilterRecordFieldRead';
import { toEventVariableOperand } from '@/workflow/step-filter-expression/internal/toEventVariableOperand';

const RAW_READ_FAILURE_REASONS = ['UNKNOWN_FIELD', 'UNSUPPORTED_FIELD_PATH'];

export const resolveRecordFieldOperand = ({
  mode,
  ...recordFieldRead
}: StepFilterRecordFieldRead & {
  mode: StepFilterConversionMode;
}): StepFilterOperand => {
  try {
    return resolveKnownRecordFieldOperand(recordFieldRead);
  } catch (error) {
    if (
      mode === 'STRICT' ||
      !(error instanceof CustomError) ||
      !RAW_READ_FAILURE_REASONS.includes(error.code ?? '')
    ) {
      throw error;
    }

    return toEventVariableOperand([
      'properties',
      recordFieldRead.snapshotName,
      ...recordFieldRead.fieldPath,
    ]);
  }
};
