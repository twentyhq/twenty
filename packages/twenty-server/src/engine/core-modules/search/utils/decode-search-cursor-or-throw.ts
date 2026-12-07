import { isNonEmptyString, isNumber } from '@sniptt/guards';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { decodeCursor } from 'src/engine/api/common/utils/cursors.util';
import { type SearchCursor } from 'src/engine/core-modules/search/types/search-cursor.type';
import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';

export const decodeSearchCursorOrThrow = (after: string): SearchCursor => {
  const { lastScore, lastObjectNameSingular, lastRecordId } =
    decodeCursor<Partial<SearchCursor>>(after);

  if (
    !isNumber(lastScore) ||
    !isNonEmptyString(lastObjectNameSingular) ||
    !isNonEmptyString(lastRecordId)
  ) {
    throw new CommonQueryRunnerException(
      `Invalid cursor: ${after}`,
      CommonQueryRunnerExceptionCode.INVALID_CURSOR,
      { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
    );
  }

  return { lastScore, lastObjectNameSingular, lastRecordId };
};
