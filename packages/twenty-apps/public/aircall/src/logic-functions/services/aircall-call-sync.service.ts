import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { buildTwentyCallFields } from 'src/logic-functions/utils/build-twenty-call-fields.util';
import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';

export type AircallCallSyncOutcome = 'SAVED' | 'SKIPPED_DELETED';

export class AircallCallSyncService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly applicationId = getApplicationIdOrThrow();

  async saveCallOrThrow(call: AircallCall): Promise<AircallCallSyncOutcome> {
    const id = computeAircallRecordId(`call:${call.id}`);

    // An upsert would restore a call that someone deleted in Twenty
    if (await this.isCallDeletedOrThrow(id)) {
      return 'SKIPPED_DELETED';
    }

    await this.coreApiClient.mutation({
      createCall: {
        __args: {
          data: {
            id,
            applicationId: this.applicationId,
            ...buildTwentyCallFields(call),
          },
          upsert: true,
        },
        id: true,
      },
    });

    return 'SAVED';
  }

  private async isCallDeletedOrThrow(id: string): Promise<boolean> {
    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: {
          filter: { id: { eq: id }, deletedAt: { is: 'NOT_NULL' } },
          first: 1,
        },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(calls)) {
      throw new AircallCallSyncError({
        message: 'Calls query returned no connection',
      });
    }

    return isNonEmptyArray(calls.edges);
  }
}
