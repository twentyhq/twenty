import { type StepFilterOperand } from '@/utils/step-filter-expression/internal/StepFilterOperand';

export type StepFilterValue =
  | { kind: 'LITERAL'; text: string }
  | { kind: 'VARIABLE'; operand: StepFilterOperand; isNullable: boolean };
