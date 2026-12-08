import { isDefined } from 'twenty-shared/utils';

import {
  CALL_SEED_COMPANY_LINE_HANDLE,
  CALL_SEED_TEMPLATES,
} from 'src/engine/workspace-manager/dev-seeder/data/constants/call-data-seeds.constant';
import { WORKSPACE_MEMBER_DATA_SEEDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { type CallParticipantRole } from 'src/modules/call/standard-objects/call-participant.workspace-entity';

export type CallParticipantDataSeed = {
  id: string;
  callId: string;
  handle: string;
  displayName: string | null;
  role: CallParticipantRole;
  personId: string | null;
  workspaceMemberId: string | null;
};

export const CALL_PARTICIPANT_DATA_SEED_COLUMNS: (keyof CallParticipantDataSeed)[] =
  [
    'id',
    'callId',
    'handle',
    'displayName',
    'role',
    'personId',
    'workspaceMemberId',
  ];

const buildCallParticipantSeedId = (index: number): string =>
  `20202020-${index.toString(16).padStart(4, '0')}-4e7c-8001-ca11ca11ca22`;

const getWorkspaceMemberDisplayName = (
  workspaceMemberId: string,
): string | null => {
  const workspaceMember = WORKSPACE_MEMBER_DATA_SEEDS.find(
    ({ id }) => id === workspaceMemberId,
  );

  return isDefined(workspaceMember)
    ? `${workspaceMember.nameFirstName} ${workspaceMember.nameLastName}`
    : null;
};

export const CALL_PARTICIPANT_DATA_SEEDS: CallParticipantDataSeed[] =
  CALL_SEED_TEMPLATES.flatMap((template, index) => {
    const isOutbound = template.direction === 'OUTBOUND';

    return [
      {
        id: buildCallParticipantSeedId(index * 2 + 1),
        callId: template.id,
        handle: CALL_SEED_COMPANY_LINE_HANDLE,
        displayName: getWorkspaceMemberDisplayName(template.workspaceMemberId),
        role: isOutbound ? 'FROM' : 'TO',
        personId: null,
        workspaceMemberId: template.workspaceMemberId,
      },
      {
        id: buildCallParticipantSeedId(index * 2 + 2),
        callId: template.id,
        handle: template.contactHandle,
        displayName: template.contactName,
        role: isOutbound ? 'TO' : 'FROM',
        personId: template.personId,
        workspaceMemberId: null,
      },
    ];
  });
