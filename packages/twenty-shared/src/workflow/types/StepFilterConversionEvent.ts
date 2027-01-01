import { type ValidationRuleDatabaseEventAction } from '@/types/ValidationRuleDatabaseEventAction';

export type StepFilterConversionEvent =
  | { kind: 'RECORD_EVENT'; action: ValidationRuleDatabaseEventAction }
  | { kind: 'APP_EVENT' };
