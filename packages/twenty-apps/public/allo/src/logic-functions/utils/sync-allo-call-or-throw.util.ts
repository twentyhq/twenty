import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallParticipantRecord } from 'src/logic-functions/types/call-participant-record.type';
import { type CallUpsertOutcome } from 'src/logic-functions/types/call-upsert-outcome.type';
import { buildAlloCallSyncFields } from 'src/logic-functions/utils/build-allo-call-sync-fields.util';
import { computeAlloCallId } from 'src/logic-functions/utils/compute-allo-call-id.util';
import { computeAlloCallParticipantId } from 'src/logic-functions/utils/compute-allo-call-participant-id.util';
import { findPersonIdsByPhoneOrThrow } from 'src/logic-functions/utils/find-person-ids-by-phone-or-throw.util';
import { findWorkspaceMemberIdByEmailOrThrow } from 'src/logic-functions/utils/find-workspace-member-id-by-email-or-throw.util';
import { getAlloCallDirection } from 'src/logic-functions/utils/get-allo-call-direction.util';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';
import { normalizePhoneHandle } from 'src/logic-functions/utils/normalize-phone-handle.util';
import { syncCallParticipantsOrThrow } from 'src/logic-functions/utils/sync-call-participants-or-throw.util';
import { syncCallTargetsOrThrow } from 'src/logic-functions/utils/sync-call-targets-or-throw.util';
import { upsertCallOrThrow } from 'src/logic-functions/utils/upsert-call-or-throw.util';

export type AlloCallSyncResult = {
  outcome: CallUpsertOutcome;
  createdParticipantCount: number;
  createdTargetCount: number;
};

export const syncAlloCallOrThrow = async ({
  coreApiClient,
  call,
  applicationId,
}: {
  coreApiClient: Pick<CoreApiClient, 'query' | 'mutation'>;
  call: AlloCallCompletedEvent;
  applicationId: string;
}): Promise<AlloCallSyncResult> => {
  const callId = computeAlloCallId(call.id);

  const outcome = await upsertCallOrThrow({
    coreApiClient,
    callId,
    fields: buildAlloCallSyncFields({ call, applicationId }),
  });

  if (outcome === 'SKIPPED_DELETED') {
    return { outcome, createdParticipantCount: 0, createdTargetCount: 0 };
  }

  const externalParty = getAlloCallExternalParty(call);

  const [personIds, workspaceMemberId] = await Promise.all([
    isNonEmptyString(externalParty.number)
      ? findPersonIdsByPhoneOrThrow({
          coreApiClient,
          phoneNumber: externalParty.number,
        })
      : Promise.resolve([]),
    findWorkspaceMemberIdByEmailOrThrow({
      coreApiClient,
      email: call.userEmail,
    }),
  ]);

  const externalSide = {
    personId: personIds[0] ?? null,
    workspaceMemberId: null,
  };
  const teammateSide = { personId: null, workspaceMemberId };
  const isOutbound = getAlloCallDirection(call) === 'OUTBOUND';

  const callParticipants: CallParticipantRecord[] = [
    {
      id: computeAlloCallParticipantId({ alloCallId: call.id, role: 'FROM' }),
      callId,
      role: 'FROM',
      handle: normalizePhoneHandle(call.fromNumber),
      displayName: call.fromName,
      ...(isOutbound ? teammateSide : externalSide),
    },
    {
      id: computeAlloCallParticipantId({ alloCallId: call.id, role: 'TO' }),
      callId,
      role: 'TO',
      handle: normalizePhoneHandle(call.toNumber),
      displayName: call.toName,
      ...(isOutbound ? externalSide : teammateSide),
    },
  ];

  const createdParticipantCount = await syncCallParticipantsOrThrow({
    coreApiClient,
    callParticipants,
  });

  const createdTargetCount = await syncCallTargetsOrThrow({
    coreApiClient,
    alloCallId: call.id,
    callId,
    personIds,
  });

  return { outcome, createdParticipantCount, createdTargetCount };
};
