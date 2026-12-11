import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AlloPersonMatchingService } from 'src/logic-functions/services/allo-person-matching.service';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import {
  type CallParticipantRecord,
  type CallSyncFields,
} from 'src/logic-functions/types/call-sync-fields.type';
import { buildAlloCallParticipants } from 'src/logic-functions/utils/build-allo-call-participants.util';
import { buildAlloCallSyncFields } from 'src/logic-functions/utils/build-allo-call-sync-fields.util';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';

type CallUpsertOutcome = 'CREATED' | 'UPDATED' | 'SKIPPED_DELETED';

export type AlloCallSyncResult = {
  outcome: CallUpsertOutcome;
  createdParticipantCount: number;
};

type CallFilter = {
  id: { eq: string };
  deletedAt?: { is: 'NOT_NULL' };
};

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
      return { outcome, createdParticipantCount: 0 };
    }

    const externalParty = getAlloCallExternalParty(call);
    const [personId, workspaceMemberId] = await Promise.all([
      this.personMatchingService.findOrCreatePersonIdOrThrow({
        phoneNumber: externalParty.number,
        name: externalParty.name,
        // Like WhatsApp's default, only people the rep reached out to become contacts
        canCreatePerson: call.type === 'OUTBOUND',
      }),
      this.personMatchingService.findWorkspaceMemberIdByEmailOrThrow(
        call.userEmail,
      ),
    ]);

    return {
      outcome,
      createdParticipantCount: await this.createMissingParticipantsOrThrow(
        buildAlloCallParticipants({
          call,
          callId,
          personId,
          workspaceMemberId,
        }),
      ),
    };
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

  private async createMissingParticipantsOrThrow(
    participants: CallParticipantRecord[],
  ): Promise<number> {
    const participantIds = participants.map((participant) => participant.id);
    const existingIds =
      await this.findExistingOrTrashedParticipantIdsOrThrow(participantIds);
    const missingParticipants = participants.filter(
      (participant) => !existingIds.has(participant.id),
    );

    if (!isNonEmptyArray(missingParticipants)) {
      return 0;
    }

    try {
      await this.coreApiClient.mutation({
        createCallParticipants: {
          __args: { data: missingParticipants },
          id: true,
        },
      });
    } catch (error) {
      const idsAfterFailure =
        await this.findExistingOrTrashedParticipantIdsOrThrow(participantIds);

      if (
        !missingParticipants.every((participant) =>
          idsAfterFailure.has(participant.id),
        )
      ) {
        throw error;
      }

      return 0;
    }

    return missingParticipants.length;
  }

  // Trashed participants count as existing, so a late delivery never brings them back
  private async findExistingOrTrashedParticipantIdsOrThrow(
    participantIds: string[],
  ): Promise<Set<string>> {
    const findIdsOrThrow = async (filter: {
      id: { in: string[] };
      deletedAt?: { is: 'NOT_NULL' };
    }): Promise<string[]> => {
      const { callParticipants } = await this.coreApiClient.query({
        callParticipants: {
          __args: { filter, first: participantIds.length },
          edges: { node: { id: true } },
        },
      });

      if (!isDefined(callParticipants)) {
        throw new Error('Call participants query returned no connection');
      }

      return callParticipants.edges.map(
        (edge: { node: { id: string } }) => edge.node.id,
      );
    };
    const [activeIds, trashedIds] = await Promise.all([
      findIdsOrThrow({ id: { in: participantIds } }),
      findIdsOrThrow({
        id: { in: participantIds },
        deletedAt: { is: 'NOT_NULL' },
      }),
    ]);

    return new Set([...activeIds, ...trashedIds]);
  }
}
