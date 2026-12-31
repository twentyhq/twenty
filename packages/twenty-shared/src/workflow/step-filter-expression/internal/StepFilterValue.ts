import { type StepFilterOperand } from '@/workflow/step-filter-expression/internal/StepFilterOperand';

export type StepFilterValue =
  | { kind: 'LITERAL'; text: string }
  | { kind: 'VARIABLE'; operand: StepFilterOperand; isNullable: boolean };
