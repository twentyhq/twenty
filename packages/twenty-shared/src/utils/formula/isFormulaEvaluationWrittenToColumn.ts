import { type FieldMetadataFormulaEvaluation } from '@/types/FieldMetadataFormulaEvaluation';

export const isFormulaEvaluationWrittenToColumn = (
  evaluation: FieldMetadataFormulaEvaluation | undefined,
): evaluation is Exclude<FieldMetadataFormulaEvaluation, 'QUERY_TIME'> =>
  evaluation === 'STORED' || evaluation === 'WRITE_TIME';
