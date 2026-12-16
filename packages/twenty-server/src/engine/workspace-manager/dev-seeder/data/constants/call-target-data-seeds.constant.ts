import { type CallParticipantDataSeed } from 'src/engine/workspace-manager/dev-seeder/data/constants/call-participant-data-seeds.constant';
import {
  BUILD_TARGET_SEED_ID,
  BUILD_TARGET_SEEDS,
  GROUP_PERSON_IDS_BY_PARENT_ID,
  type TargetColumnsDataSeed,
} from 'src/engine/workspace-manager/dev-seeder/data/constants/message-calendar-target-data-seeds.constant';

export type CallTargetDataSeed = TargetColumnsDataSeed & {
  id: string;
  callId: string;
  isAutomaticallyAssigned: boolean;
  isManuallyAssigned: boolean;
};

export const CALL_TARGET_DATA_SEED_COLUMNS: (keyof CallTargetDataSeed)[] = [
  'id',
  'callId',
  'targetPersonId',
  'targetCompanyId',
  'targetOpportunityId',
  'isAutomaticallyAssigned',
  'isManuallyAssigned',
];

export const getCallTargetDataSeeds = (
  callParticipantSeeds: CallParticipantDataSeed[],
): CallTargetDataSeed[] =>
  BUILD_TARGET_SEEDS({
    personIdsByParentId: GROUP_PERSON_IDS_BY_PARENT_ID({
      participants: callParticipantSeeds,
      getParentId: (participant) => participant.callId,
      getPersonId: (participant) => participant.personId,
    }),
    createTargetSeed: ({ index, parentId, targetColumns }) => ({
      id: BUILD_TARGET_SEED_ID({ index, nodeSuffix: 'ca11ca11ca33' }),
      callId: parentId,
      ...targetColumns,
      isAutomaticallyAssigned: true,
      isManuallyAssigned: false,
    }),
  });
