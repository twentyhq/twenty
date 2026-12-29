import { type StepFilterConversionFailureReason } from '@/workflow/types/StepFilterConversionFailureReason';
import { CustomError } from '@/utils/errors/CustomError';

export const throwStepFilterConversionError = ({
  reason,
  message,
}: {
  reason: StepFilterConversionFailureReason;
  message: string;
}): never => {
  throw new CustomError(message, reason);
};
