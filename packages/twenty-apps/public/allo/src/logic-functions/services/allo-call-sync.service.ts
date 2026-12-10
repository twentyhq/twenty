import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AlloPersonMatchingService } from 'src/logic-functions/services/allo-person-matching.service';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import {
  type CallParticipantRecord,
  type CallSyncFields,
} from 'src/logic-functions/types/call-sync-fields.type';
import {
  buildAlloCallParticipants,
  buildAlloCallSyncFields,
  getAlloCallExternalParty,
} from 'src/logic-functions/utils/build-allo-call-records.util';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

type CallUpsertOutcome = 'CREATED' | 'UPDATED' | 'SKIPPED_DELETED';

export type AlloCallSyncResult = {
  outcome: CallUpsertOutcome;
  createdParticipantCount: number;
  createdTargetCount: number;
};

type CallFilter = {
  id: { eq: string };
  deletedAt?: { is: 'NOT_NULL' };
};

type IdsFilter = {
  id: { in: string[] };
  deletedAt?: { is: 'NOT_NULL' };
};

type CallTargetsFilter = {
  callId: { eq: string };
  deletedAt?: { is: 'NOT_NULL' };
};

const CALL_TARGETS_PER_CALL_MAX = 100;

export class AlloCallSyncService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly personMatchingService = new AlloPersonMatchingService();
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
    const callId = computeAlloRecordId(`call:${call.id}`);
    const outcome = await this.upsertCallOrThrow({
      callId,
      fields: buildAlloCallSyncFields({
        call,
        applicationId: this.applicationId,
      }),
    });

    if (outcome === 'SKIPPED_DELETED') {
      return { outcome, createdParticipantCount: 0, createdTargetCount: 0 };
    }

    const [personIds, workspaceMemberId] = await Promise.all([
      this.personMatchingService.findPersonIdsByPhoneOrThrow(
        getAlloCallExternalParty(call).number,
      ),
      this.personMatchingService.findWorkspaceMemberIdByEmailOrThrow(
        call.userEmail,
      ),
    ]);

    const createdParticipantCount = await this.createMissingParticipantsOrThrow(
      buildAlloCallParticipants({
        call,
        callId,
        personId: personIds[0] ?? null,
        workspaceMemberId,
      }),
    );

    const createdTargetCount = await this.createMissingTargetsOrThrow({
      alloCallId: call.id,
      callId,
      personIds,
    });

    return { outcome, createdParticipantCount, createdTargetCount };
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

  private createMissingParticipantsOrThrow(
    participants: CallParticipantRecord[],
  ): Promise<number> {
    return this.createMissingRecordsOrThrow({
      records: participants,
      findIds: async (filter) => {
        const { callParticipants } = await this.coreApiClient.query({
          callParticipants: {
            __args: { filter, first: participants.length },
            edges: { node: { id: true } },
          },
        });

        if (!isDefined(callParticipants)) {
          throw new Error('Call participants query returned no connection');
        }

        return callParticipants.edges.map(
          (edge: { node: { id: string } }) => edge.node.id,
        );
      },
      createRecords: async (records) => {
        await this.coreApiClient.mutation({
          createCallParticipants: { __args: { data: records }, id: true },
        });
      },
    });
  }

  private async createMissingTargetsOrThrow({
    alloCallId,
    callId,
    personIds,
  }: {
    alloCallId: string;
    callId: string;
    personIds: string[];
  }): Promise<number> {
    if (!isNonEmptyArray(personIds)) {
      return 0;
    }

    // Hand-added links have other ids, and a link the user removed must not come back
    const [activePersonIds, deletedPersonIds] = await Promise.all([
      this.findTargetedPersonIdsOrThrow({ callId: { eq: callId } }),
      this.findTargetedPersonIdsOrThrow({
        callId: { eq: callId },
        deletedAt: { is: 'NOT_NULL' },
      }),
    ]);
    const targetedPersonIds = new Set([
      ...activePersonIds,
      ...deletedPersonIds,
    ]);
    const callTargets = [...new Set(personIds)]
      .filter((personId) => !targetedPersonIds.has(personId))
      .map((personId) => ({
        id: computeAlloRecordId(`call-target:${alloCallId}:${personId}`),
        callId,
        targetPersonId: personId,
        isAutomaticallyAssigned: true,
        isManuallyAssigned: false,
      }));

    return this.createMissingRecordsOrThrow({
      records: callTargets,
      findIds: async (filter) => {
        const { callTargets: foundCallTargets } =
          await this.coreApiClient.query({
            callTargets: {
              __args: { filter, first: callTargets.length },
              edges: { node: { id: true } },
            },
          });

        if (!isDefined(foundCallTargets)) {
          throw new Error('Call targets query returned no connection');
        }

        return foundCallTargets.edges.map(
          (edge: { node: { id: string } }) => edge.node.id,
        );
      },
      createRecords: async (records) => {
        await this.coreApiClient.mutation({
          createCallTargets: { __args: { data: records }, id: true },
        });
      },
    });
  }

  private async findTargetedPersonIdsOrThrow(
    filter: CallTargetsFilter,
  ): Promise<string[]> {
    const { callTargets } = await this.coreApiClient.query({
      callTargets: {
        __args: { filter, first: CALL_TARGETS_PER_CALL_MAX },
        edges: { node: { targetPersonId: true } },
      },
    });

    if (!isDefined(callTargets)) {
      throw new Error('Call targets query returned no connection');
    }

    return callTargets.edges
      .map(
        (edge: { node: { targetPersonId?: string | null } }) =>
          edge.node.targetPersonId,
      )
      .filter(isDefined);
  }

  // Records the user deleted count as existing, so a late delivery never brings them back
  private async findExistingOrDeletedIdsOrThrow({
    ids,
    findIds,
  }: {
    ids: string[];
    findIds: (filter: IdsFilter) => Promise<string[]>;
  }): Promise<Set<string>> {
    const [activeIds, deletedIds] = await Promise.all([
      findIds({ id: { in: ids } }),
      findIds({ id: { in: ids }, deletedAt: { is: 'NOT_NULL' } }),
    ]);

    return new Set([...activeIds, ...deletedIds]);
  }

  private async createMissingRecordsOrThrow<TRecord extends { id: string }>({
    records,
    findIds,
    createRecords,
  }: {
    records: TRecord[];
    findIds: (filter: IdsFilter) => Promise<string[]>;
    createRecords: (records: TRecord[]) => Promise<void>;
  }): Promise<number> {
    if (!isNonEmptyArray(records)) {
      return 0;
    }

    const ids = records.map((record) => record.id);
    const existingIds = await this.findExistingOrDeletedIdsOrThrow({
      ids,
      findIds,
    });
    const missingRecords = records.filter(
      (record) => !existingIds.has(record.id),
    );

    if (!isNonEmptyArray(missingRecords)) {
      return 0;
    }

    try {
      await createRecords(missingRecords);
    } catch (error) {
      const idsAfterFailure = await this.findExistingOrDeletedIdsOrThrow({
        ids,
        findIds,
      });

      if (!missingRecords.every((record) => idsAfterFailure.has(record.id))) {
        throw error;
      }

      return 0;
    }

    return missingRecords.length;
  }
}
