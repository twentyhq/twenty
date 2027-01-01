import { type StepFilterConversionFailureReason } from './StepFilterConversionFailureReason';

export type StepFilterConversionFailure = {
  stepFilterId?: string;
  reason: StepFilterConversionFailureReason;
  message: string;
};
