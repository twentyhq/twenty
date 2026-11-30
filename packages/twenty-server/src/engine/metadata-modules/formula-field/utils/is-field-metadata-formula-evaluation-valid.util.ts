import { FIELD_METADATA_FORMULA_EVALUATIONS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

// The formula input is JSON, so an evaluation can arrive misspelled
export const isFieldMetadataFormulaEvaluationValid = (
  evaluation: unknown,
): boolean =>
  !isDefined(evaluation) ||
  FIELD_METADATA_FORMULA_EVALUATIONS.some(
    (knownEvaluation) => knownEvaluation === evaluation,
  );
