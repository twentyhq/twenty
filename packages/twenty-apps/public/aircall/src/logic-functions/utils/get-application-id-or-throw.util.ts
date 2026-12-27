import { isNonEmptyString } from '@sniptt/guards';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';

export const getApplicationIdOrThrow = (): string => {
  const applicationId = process.env.APPLICATION_ID;

  if (!isNonEmptyString(applicationId)) {
    throw new AircallCallSyncError({
      message: 'APPLICATION_ID is missing from the logic function runtime',
    });
  }

  return applicationId;
};
