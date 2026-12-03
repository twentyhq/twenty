import { isObject } from '@sniptt/guards';
import { type FieldMetadataFormula } from 'twenty-shared/types';
import {
  getFieldMetadataFormulaEvaluation,
  isDefined,
  isFormulaEvaluationWrittenToColumn,
} from 'twenty-shared/utils';

import { type RecordQueryFormulaMode } from 'src/engine/api/common/common-query-runners/utils/create-record-query-timer.util';

type FieldMode = Exclude<RecordQueryFormulaMode, 'none' | 'mixed'>;

const modeByFormula = new WeakMap<FieldMetadataFormula, FieldMode>();

const getFieldMode = (formula?: FieldMetadataFormula | null): FieldMode => {
  if (!isObject(formula)) {
    return 'ordinary';
  }

  const cachedMode = modeByFormula.get(formula);

  if (isDefined(cachedMode)) {
    return cachedMode;
  }

  const evaluation = getFieldMetadataFormulaEvaluation({ formula });
  let mode: FieldMode = 'ordinary';

  if (isDefined(evaluation)) {
    mode = isFormulaEvaluationWrittenToColumn(evaluation)
      ? 'stored'
      : 'query_time';
  }

  modeByFormula.set(formula, mode);

  return mode;
};

export const includeFieldInRecordQueryFormulaMode = ({
  mode,
  formula,
}: {
  mode: RecordQueryFormulaMode;
  formula?: FieldMetadataFormula | null;
}): RecordQueryFormulaMode => {
  const fieldMode = getFieldMode(formula);

  if (fieldMode === 'ordinary') {
    return mode === 'none' ? 'ordinary' : mode;
  }

  return mode === 'none' || mode === 'ordinary' || mode === fieldMode
    ? fieldMode
    : 'mixed';
};
