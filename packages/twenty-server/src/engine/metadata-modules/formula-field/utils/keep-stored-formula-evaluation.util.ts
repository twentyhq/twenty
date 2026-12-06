import { type FieldMetadataFormula } from 'twenty-shared/types';
import { isFormulaEvaluationWrittenToColumn } from 'twenty-shared/utils';

// A missing evaluation means QUERY_TIME
export const keepStoredFormulaEvaluation = (
  evaluation: FieldMetadataFormula['evaluation'],
): Pick<FieldMetadataFormula, 'evaluation'> =>
  isFormulaEvaluationWrittenToColumn(evaluation) ? { evaluation } : {};
