import { isObject } from '@sniptt/guards';
import { type FieldMetadataFormula } from 'twenty-shared/types';
import {
  getFieldMetadataFormulaEvaluation,
  isDefined,
} from 'twenty-shared/utils';

import { type RecordQueryFormulaMode } from 'src/engine/api/common/common-query-runners/metrics/create-record-query-timer.util';

type FieldMode = Exclude<RecordQueryFormulaMode, 'none' | 'mixed'>;

const modeByFormula = new WeakMap<FieldMetadataFormula, FieldMode>();
const MODE_BY_EVALUATION = {
  QUERY_TIME: 'query_time',
  STORED: 'stored',
  WRITE_TIME: 'stored',
} as const;

const getFieldMode = (formula?: FieldMetadataFormula | null): FieldMode => {
  if (!isObject(formula)) {
    return 'ordinary';
  }

  const cachedMode = modeByFormula.get(formula);

  if (isDefined(cachedMode)) {
    return cachedMode;
  }

  const evaluation = getFieldMetadataFormulaEvaluation({ formula });
  const mode = isDefined(evaluation)
    ? MODE_BY_EVALUATION[evaluation]
    : 'ordinary';

  modeByFormula.set(formula, mode);

  return mode;
};

export const includeFieldInFormulaMetricMode = ({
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
