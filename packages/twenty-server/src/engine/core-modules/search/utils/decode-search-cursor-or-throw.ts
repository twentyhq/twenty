import { isNonEmptyString, isNull, isNumber, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { decodeCursor } from 'src/engine/api/common/utils/cursors.util';
import { type SearchCursor } from 'src/engine/core-modules/search/types/search-cursor.type';
import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';

export const decodeSearchCursorOrThrow = (after: string): SearchCursor => {
  const {
    lastRanks,
    lastObjectNameSingular,
    lastRecordId,
    lastLabelIdentifierValues,
  } = decodeCursor<Partial<SearchCursor>>(after);

  const tsRankCD = lastRanks?.tsRankCD;
  const tsRank = lastRanks?.tsRank;

  if (
    !isNumber(tsRankCD) ||
    !isNumber(tsRank) ||
    !isNonEmptyString(lastObjectNameSingular) ||
    !isNonEmptyString(lastRecordId) ||
    (isDefined(lastLabelIdentifierValues) &&
      (!Array.isArray(lastLabelIdentifierValues) ||
        !lastLabelIdentifierValues.every(
          (value) => isString(value) || isNull(value),
        )))
  ) {
    throw new CommonQueryRunnerException(
      `Invalid cursor: ${after}`,
      CommonQueryRunnerExceptionCode.INVALID_CURSOR,
      { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
    );
  }

  return {
    lastRanks: { tsRankCD, tsRank },
    lastObjectNameSingular,
    lastRecordId,
    lastLabelIdentifierValues,
  };
};
