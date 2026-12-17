import { isUndefined } from '@sniptt/guards';
import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { getBillingSubscription } from 'twenty-sdk/billing';

import { type FreeCallRecordingUsage } from 'src/front-components/types/free-call-recording-usage.type';
import { getFreeCallRecordingAllowance } from 'src/logic-functions/domain/get-free-call-recording-allowance.util';
import { parseUsedFreeCallRecordingMinutes } from 'src/logic-functions/utils/parse-used-free-call-recording-minutes.util';

export const fetchFreeCallRecordingUsage = async ({
  metadataClient,
  now,
}: {
  metadataClient: Pick<MetadataApiClient, 'query'>;
  now: Date;
}): Promise<FreeCallRecordingUsage | undefined> => {
  const allowance = getFreeCallRecordingAllowance({
    subscription: await getBillingSubscription(),
    now,
  });

  if (isUndefined(allowance)) {
    return undefined;
  }

  const { appKeyValue } = await metadataClient.query({
    appKeyValue: {
      __args: { key: allowance.usedMinutesKey, scope: 'WORKSPACE' },
      value: true,
    },
  });

  return {
    freeMinutes: allowance.freeMinutes,
    usedMinutes: Math.min(
      allowance.freeMinutes,
      parseUsedFreeCallRecordingMinutes(appKeyValue?.value),
    ),
    resetsAt: allowance.resetsAt,
  };
};
