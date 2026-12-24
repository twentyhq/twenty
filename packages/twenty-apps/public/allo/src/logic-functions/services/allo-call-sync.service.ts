import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CONTACT_CREATION_POLICY } from 'src/constants/allo-application-variables.constant';
import { AlloCallChildRecordsService } from 'src/logic-functions/services/allo-call-child-records.service';
import { AlloPersonMatchingService } from 'src/logic-functions/services/allo-person-matching.service';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { type CallSyncFields } from 'src/logic-functions/types/call-sync-fields.type';
import { buildAlloCallParticipants } from 'src/logic-functions/utils/build-allo-call-participants.util';
import { buildAlloCallSyncFields } from 'src/logic-functions/utils/build-allo-call-sync-fields.util';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';
import { type AlloSettings } from 'src/types/allo-settings.type';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

type CallUpsertOutcome = 'CREATED' | 'UPDATED';

export type AlloCallSyncResult = {
  outcome: CallUpsertOutcome | 'SKIPPED_DELETED';
  createdParticipantCount: number;
  createdTargetCount: number;
};

export const getAlloCallId = (alloCallId: string): string =>
  computeAlloRecordId(`call:${alloCallId}`);

type CallFilter = {
  id: { eq: string };
  deletedAt?: { is: 'NOT_NULL' };
};

export class AlloCallSyncService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly personMatchingService = new AlloPersonMatchingService();
  private readonly callChildRecordsService = new AlloCallChildRecordsService();
  private readonly applicationId = getApplicationIdOrThrow();

  async syncCallOrThrow({
    call,
    answeredAt,
    canCreatePerson,
  }: {
    call: AlloCallCompletedEvent;
    answeredAt?: string;
    canCreatePerson: boolean;
  }): Promise<AlloCallSyncResult & { personName: string | null }> {
    const callId = getAlloCallId(call.id);

    if (await this.isCallTrashedOrThrow(call.id)) {
      return {
        outcome: 'SKIPPED_DELETED',
        createdParticipantCount: 0,
        createdTargetCount: 0,
        personName: null,
      };
    }

    const externalParty = getAlloCallExternalParty(call);
    const { contactCreationPolicy, isNameMatchingEnabled } =
      resolveAlloSettings(process.env);
    const [person, workspaceMemberId] = await Promise.all([
      this.personMatchingService.findOrCreatePersonOrThrow({
        phoneNumber: externalParty.number,
        name: externalParty.name,
        isNameMatchingEnabled,
        canCreatePerson:
          canCreatePerson &&
          this.isPersonCreationAllowedByPolicy({
            callType: call.type,
            contactCreationPolicy,
          }),
      }),
      this.personMatchingService.findWorkspaceMemberIdByEmailOrThrow(
        call.userEmail,
      ),
    ]);
    const personId = person?.id ?? null;
    const personName = person?.name ?? null;
    const outcome = await this.upsertCallOrThrow({
      callId,
      fields: {
        ...buildAlloCallSyncFields({
          call,
          applicationId: this.applicationId,
          personName,
        }),
        ...(isNonEmptyString(answeredAt) && { answeredAt }),
      },
    });

    const createdParticipantCount =
      await this.callChildRecordsService.createMissingCallParticipantsOrThrow(
        buildAlloCallParticipants({
          call,
          callId,
          personId,
          workspaceMemberId,
        }),
      );
    const createdTargetCount = isDefined(personId)
      ? await this.callChildRecordsService.createMissingCallTargetsOrThrow(
          await this.callChildRecordsService.buildCallTargetsOrThrow({
            callIdsByPersonId: new Map([[personId, [callId]]]),
          }),
        )
      : 0;

    return {
      outcome,
      createdParticipantCount,
      createdTargetCount,
      personName,
    };
  }

  async findSyncedCallIdsOrThrow(alloCallIds: string[]): Promise<Set<string>> {
    if (alloCallIds.length === 0) {
      return new Set();
    }

    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: {
          filter: { id: { in: alloCallIds.map(getAlloCallId) } },
          first: alloCallIds.length,
        },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(calls)) {
      throw new AlloSyncError({
        message: 'Calls query returned no connection',
      });
    }

    return new Set(
      calls.edges.map((edge: { node: { id: string } }) => edge.node.id),
    );
  }

  private isPersonCreationAllowedByPolicy({
    callType,
    contactCreationPolicy,
  }: { callType: AlloCallCompletedEvent['type'] } & Pick<
    AlloSettings,
    'contactCreationPolicy'
  >): boolean {
    switch (contactCreationPolicy) {
      case ALLO_CONTACT_CREATION_POLICY.none:
        return false;
      case ALLO_CONTACT_CREATION_POLICY.outboundAndInbound:
        return true;
      case ALLO_CONTACT_CREATION_POLICY.outbound:
        return callType === 'OUTBOUND';
    }
  }

  private async upsertCallOrThrow({
    callId,
    fields,
  }: {
    callId: string;
    fields: CallSyncFields;
  }): Promise<CallUpsertOutcome> {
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

  async isCallTrashedOrThrow(alloCallId: string): Promise<boolean> {
    return this.doesCallMatchOrThrow({
      id: { eq: getAlloCallId(alloCallId) },
      deletedAt: { is: 'NOT_NULL' },
    });
  }

  private async doesCallMatchOrThrow(filter: CallFilter): Promise<boolean> {
    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: { filter, first: 1 },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(calls)) {
      throw new AlloSyncError({
        message: 'Calls query returned no connection',
      });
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
