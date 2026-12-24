import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import {
  ALLO_START_PEOPLE_SYNC_DELAY_MILLISECONDS,
  ALLO_SYNC_PEOPLE_JOB_RETRY_LIMIT,
} from 'src/constants/allo-sync-people.constant';
import { ALLO_START_PEOPLE_SYNC_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { saveApplicationVariableOrThrow } from 'src/front-components/utils/save-application-variable-or-throw.util';

const startPeopleSyncOrThrow = async (): Promise<void> => {
  await new MetadataApiClient().mutation({
    enqueueJobs: {
      __args: {
        input: {
          logicFunctionUniversalIdentifier:
            ALLO_START_PEOPLE_SYNC_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
          jobs: [{ payload: {} }],
          retryLimit: ALLO_SYNC_PEOPLE_JOB_RETRY_LIMIT,
          delayMs: ALLO_START_PEOPLE_SYNC_DELAY_MILLISECONDS,
        },
      },
      enqueued: true,
    },
  });
};

export const saveAlloContactSyncOrThrow = async (
  isContactSyncEnabled: boolean,
): Promise<void> => {
  const key = ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled;

  await saveApplicationVariableOrThrow({
    key,
    value: String(isContactSyncEnabled),
  });

  if (!isContactSyncEnabled) {
    return;
  }

  try {
    await startPeopleSyncOrThrow();
  } catch (error) {
    // Left on, the setting would claim that everyone was sent
    await saveApplicationVariableOrThrow({ key, value: 'false' });

    throw error;
  }
};
