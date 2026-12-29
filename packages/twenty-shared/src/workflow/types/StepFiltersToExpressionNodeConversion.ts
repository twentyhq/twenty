import { type ExpressionNode } from '@/expression/types/ExpressionNode';

import { type StepFilterConversionFailure } from './StepFilterConversionFailure';

// A conversion without a node is a filter that lets every event through
export type StepFiltersToExpressionNodeConversion =
  | { isConverted: true; node?: ExpressionNode }
  | { isConverted: false; failures: StepFilterConversionFailure[] };
