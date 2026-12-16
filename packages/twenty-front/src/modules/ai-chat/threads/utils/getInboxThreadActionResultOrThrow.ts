import { t } from '@lingui/core/macro';
import { type Nullable } from 'twenty-shared/types';
import { CustomError, isDefined } from 'twenty-shared/utils';

export const getInboxThreadActionResultOrThrow = (
  data: Nullable<{ skippedCount: number }>,
) => {
  const skippedCount = data?.skippedCount;

  if (!isDefined(skippedCount)) {
    throw new CustomError(t`Could not finish updating the selected threads.`);
  }

  return skippedCount;
};
