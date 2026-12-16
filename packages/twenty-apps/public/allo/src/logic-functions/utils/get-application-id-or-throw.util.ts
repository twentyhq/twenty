import { isNonEmptyString } from '@sniptt/guards';

import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';

export const getApplicationIdOrThrow = (): string => {
  const applicationId = process.env.APPLICATION_ID;

  if (!isNonEmptyString(applicationId)) {
    throw new AlloSyncError({
      message: 'APPLICATION_ID is missing from the logic function runtime',
    });
  }

  return applicationId;
};
