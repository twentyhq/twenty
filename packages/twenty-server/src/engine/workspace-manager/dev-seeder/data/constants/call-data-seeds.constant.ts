import { isDefined } from 'twenty-shared/utils';

import {
  PERSON_DATA_SEED_IDS,
  PERSON_DATA_SEEDS,
} from 'src/engine/workspace-manager/dev-seeder/data/constants/person-data-seeds.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import {
  type CallDirection,
  type CallStatus,
} from 'src/modules/call/standard-objects/call.workspace-entity';

type CallDataSeed = {
  id: string;
  title: string;
  direction: CallDirection;
  status: CallStatus;
  outcome: string | null;
  startedAt: string;
  answeredAt: string | null;
  endedAt: string;
  externalId: string;
};

export const CALL_DATA_SEED_COLUMNS: (keyof CallDataSeed)[] = [
  'id',
  'title',
  'direction',
  'status',
  'outcome',
  'startedAt',
  'answeredAt',
  'endedAt',
  'externalId',
];

export const CALL_DATA_SEED_IDS = {
  ID_1: '20202020-0001-4e7c-8001-ca11ca11ca11',
  ID_2: '20202020-0002-4e7c-8001-ca11ca11ca11',
  ID_3: '20202020-0003-4e7c-8001-ca11ca11ca11',
  ID_4: '20202020-0004-4e7c-8001-ca11ca11ca11',
  ID_5: '20202020-0005-4e7c-8001-ca11ca11ca11',
  ID_6: '20202020-0006-4e7c-8001-ca11ca11ca11',
};

type CallSeedTemplate = Pick<
  CallDataSeed,
  'id' | 'direction' | 'status' | 'outcome'
> & {
  hoursAgo: number;
  ringingSeconds: number;
  talkingSeconds: number;
  workspaceMemberId: string;
  personId: string | null;
  contactHandle: string;
  formattedContactHandle?: string;
};

const SECOND_IN_MILLISECONDS = 1000;
const HOUR_IN_MILLISECONDS = 60 * 60 * SECOND_IN_MILLISECONDS;

export const CALL_SEED_COMPANY_LINE_HANDLE = '+14155550100';

export const CALL_SEED_TEMPLATES: CallSeedTemplate[] = [
  {
    id: CALL_DATA_SEED_IDS.ID_1,
    direction: 'OUTBOUND',
    status: 'ANSWERED',
    outcome: 'MEETING_BOOKED',
    hoursAgo: 2,
    ringingSeconds: 8,
    talkingSeconds: 734,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    personId: PERSON_DATA_SEED_IDS.ID_1,
    contactHandle: '+15551234567',
  },
  {
    id: CALL_DATA_SEED_IDS.ID_2,
    direction: 'INBOUND',
    status: 'ANSWERED',
    outcome: 'INTERESTED',
    hoursAgo: 5,
    ringingSeconds: 5,
    talkingSeconds: 312,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    personId: PERSON_DATA_SEED_IDS.ID_2,
    contactHandle: '+15552345678',
  },
  {
    id: CALL_DATA_SEED_IDS.ID_3,
    direction: 'OUTBOUND',
    status: 'NO_ANSWER',
    outcome: null,
    hoursAgo: 26,
    ringingSeconds: 30,
    talkingSeconds: 0,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    personId: PERSON_DATA_SEED_IDS.ID_3,
    contactHandle: '+15553456789',
  },
  {
    id: CALL_DATA_SEED_IDS.ID_4,
    direction: 'INBOUND',
    status: 'VOICEMAIL',
    outcome: 'CALLBACK_REQUESTED',
    hoursAgo: 30,
    ringingSeconds: 25,
    talkingSeconds: 41,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
    personId: PERSON_DATA_SEED_IDS.ID_4,
    contactHandle: '+15554567890',
  },
  {
    id: CALL_DATA_SEED_IDS.ID_5,
    direction: 'INBOUND',
    status: 'ANSWERED',
    outcome: 'WRONG_NUMBER',
    hoursAgo: 50,
    ringingSeconds: 6,
    talkingSeconds: 22,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    personId: null,
    contactHandle: '+33612345678',
    formattedContactHandle: '+33 6 12 34 56 78',
  },
  {
    id: CALL_DATA_SEED_IDS.ID_6,
    direction: 'OUTBOUND',
    status: 'BUSY',
    outcome: null,
    hoursAgo: 74,
    ringingSeconds: 3,
    talkingSeconds: 0,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    personId: PERSON_DATA_SEED_IDS.ID_1,
    contactHandle: '+15551234567',
  },
];

const PERSON_FULL_NAME_BY_ID = new Map(
  PERSON_DATA_SEEDS.map((person) => [
    person.id,
    `${person.nameFirstName} ${person.nameLastName}`,
  ]),
);

export const getCallSeedContactName = (
  personId: string | null,
): string | null =>
  isDefined(personId) ? (PERSON_FULL_NAME_BY_ID.get(personId) ?? null) : null;

export const getCallDataSeeds = (): CallDataSeed[] => {
  const now = Date.now();

  return CALL_SEED_TEMPLATES.map((template, index) => {
    const startedAt = now - template.hoursAgo * HOUR_IN_MILLISECONDS;
    const answeredAt =
      startedAt + template.ringingSeconds * SECOND_IN_MILLISECONDS;
    const hasBeenPickedUp = template.talkingSeconds > 0;
    const contactLabel =
      getCallSeedContactName(template.personId) ??
      template.formattedContactHandle ??
      template.contactHandle;

    return {
      id: template.id,
      title: `Call with ${contactLabel}`,
      direction: template.direction,
      status: template.status,
      outcome: template.outcome,
      startedAt: new Date(startedAt).toISOString(),
      answeredAt: hasBeenPickedUp ? new Date(answeredAt).toISOString() : null,
      endedAt: new Date(
        answeredAt + template.talkingSeconds * SECOND_IN_MILLISECONDS,
      ).toISOString(),
      externalId: `seed-call-${index + 1}`,
    };
  });
};
