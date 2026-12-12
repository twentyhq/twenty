import { Temporal } from 'temporal-polyfill';

import { expressionEvaluationNow } from '@/utils/expression/internal/expressionEvaluationNow';
import { isDefined } from '@/utils/validation/isDefined';

export const getExpressionNowInUtc = (): Temporal.ZonedDateTime =>
  isDefined(expressionEvaluationNow.current)
    ? Temporal.Instant.from(expressionEvaluationNow.current).toZonedDateTimeISO(
        'UTC',
      )
    : Temporal.Now.zonedDateTimeISO('UTC');
