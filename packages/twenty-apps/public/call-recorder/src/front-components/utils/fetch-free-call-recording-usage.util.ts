import { RestApiClient } from 'twenty-client-sdk/rest';

import { FREE_CALL_RECORDING_USAGE_ROUTE_PATH } from 'src/constants/free-call-recording-usage-route-path';
import { type FreeCallRecordingUsage } from 'src/logic-functions/types/free-call-recording-usage.type';

export const fetchFreeCallRecordingUsage = async (): Promise<
  FreeCallRecordingUsage | undefined
> =>
  (await new RestApiClient().get<FreeCallRecordingUsage | null>(
    `/s${FREE_CALL_RECORDING_USAGE_ROUTE_PATH}`,
  )) ?? undefined;
