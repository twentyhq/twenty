import { isUndefined } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';

import { FREE_CALL_RECORDING_USAGE_ROUTE_PATH } from 'src/constants/free-call-recording-usage-route-path';
import { GET_FREE_CALL_RECORDING_USAGE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { fetchFreeCallRecordingMinutes } from 'src/logic-functions/data/fetch-free-call-recording-minutes.util';
import { type FreeCallRecordingUsage } from 'src/logic-functions/types/free-call-recording-usage.type';

export const getFreeCallRecordingUsageHandler =
  async (): Promise<FreeCallRecordingUsage | null> => {
    const freeCallRecordingMinutes = await fetchFreeCallRecordingMinutes();

    if (isUndefined(freeCallRecordingMinutes)) {
      return null;
    }

    const { allowance, usedMinutes } = freeCallRecordingMinutes;

    return {
      freeMinutes: allowance.freeMinutes,
      usedMinutes: Math.min(allowance.freeMinutes, usedMinutes),
      resetsAt: allowance.resetsAt,
    };
  };

export default defineLogicFunction({
  universalIdentifier:
    GET_FREE_CALL_RECORDING_USAGE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'get-free-call-recording-usage',
  description:
    'Returns the workspace free call recording minutes and how many are used, for the Settings tab.',
  timeoutSeconds: 30,
  handler: getFreeCallRecordingUsageHandler,
  httpRouteTriggerSettings: {
    path: FREE_CALL_RECORDING_USAGE_ROUTE_PATH,
    httpMethod: 'GET',
    isAuthRequired: true,
  },
});
