import { type FIELD_METADATA_FORMULA_EVALUATIONS } from '@/constants/FieldMetadataFormulaEvaluations';

export type FieldMetadataFormulaEvaluation =
  (typeof FIELD_METADATA_FORMULA_EVALUATIONS)[number];
