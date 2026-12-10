import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallSyncFields } from 'src/logic-functions/types/call-sync-fields.type';
import { buildAlloCallSyncFields } from 'src/logic-functions/utils/build-allo-call-sync-fields.util';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

type CallUpsertOutcome = 'CREATED' | 'UPDATED' | 'SKIPPED_DELETED';

export type AlloCallSyncResult = {
  outcome: CallUpsertOutcome;
};

type CallFilter = {
  id: { eq: string };
  deletedAt?: { is: 'NOT_NULL' };
};

export class AlloCallSyncService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly applicationId: string;

  constructor() {
    const applicationId = process.env.APPLICATION_ID;

    if (!isNonEmptyString(applicationId)) {
      throw new Error(
        'APPLICATION_ID is missing from the logic function runtime',
      );
    }

    this.applicationId = applicationId;
  }

  async syncCallOrThrow(
    call: AlloCallCompletedEvent,
  ): Promise<AlloCallSyncResult> {
    const outcome = await this.upsertCallOrThrow({
      callId: computeAlloRecordId(`call:${call.id}`),
      fields: buildAlloCallSyncFields({
        call,
        applicationId: this.applicationId,
      }),
    });

    return { outcome };
  }

  private async upsertCallOrThrow({
    callId,
    fields,
  }: {
    callId: string;
    fields: CallSyncFields;
  }): Promise<CallUpsertOutcome> {
    if (
      await this.doesCallMatchOrThrow({
        id: { eq: callId },
        deletedAt: { is: 'NOT_NULL' },
      })
    ) {
      return 'SKIPPED_DELETED';
    }

    if (await this.doesCallMatchOrThrow({ id: { eq: callId } })) {
      await this.updateCallOrThrow({ callId, fields });

      return 'UPDATED';
    }

    try {
      await this.coreApiClient.mutation({
        createCall: {
          __args: { data: { id: callId, ...fields } },
          id: true,
        },
      });

      return 'CREATED';
    } catch (error) {
      const wasCreatedConcurrently = await this.doesCallMatchOrThrow({
        id: { eq: callId },
      });

      if (!wasCreatedConcurrently) {
        throw error;
      }

      await this.updateCallOrThrow({ callId, fields });

      return 'UPDATED';
    }
  }

  private async doesCallMatchOrThrow(filter: CallFilter): Promise<boolean> {
    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: { filter, first: 1 },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(calls)) {
      throw new Error('Calls query returned no connection');
    }

    return isNonEmptyArray(calls.edges);
  }

  private async updateCallOrThrow({
    callId,
    fields,
  }: {
    callId: string;
    fields: CallSyncFields;
  }): Promise<void> {
    await this.coreApiClient.mutation({
      updateCall: {
        __args: { id: callId, data: fields },
        id: true,
      },
    });
  }
}
