import { isDefined } from 'twenty-sdk/utils';

import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { type TwentyCallTarget } from 'src/logic-functions/types/twenty-call-target.type';
import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';

export const buildTwentyCallTargets = ({
  callId,
  person,
  opportunityIds,
}: {
  callId: string;
  person: Pick<MatchedPerson, 'id' | 'companyId'>;
  opportunityIds: string[];
}): TwentyCallTarget[] => {
  const sharedFields: Omit<TwentyCallTarget, 'id'> = {
    callId,
    targetPersonId: null,
    targetCompanyId: null,
    targetOpportunityId: null,
    isAutomaticallyAssigned: true,
    isManuallyAssigned: false,
  };
  const buildId = (targetId: string): string =>
    computeAircallRecordId(`call-target:${callId}:${targetId}`);

  return [
    { ...sharedFields, id: buildId(person.id), targetPersonId: person.id },
    ...(isDefined(person.companyId)
      ? [
          {
            ...sharedFields,
            id: buildId(person.companyId),
            targetCompanyId: person.companyId,
          },
        ]
      : []),
    ...opportunityIds.map((opportunityId) => ({
      ...sharedFields,
      id: buildId(opportunityId),
      targetOpportunityId: opportunityId,
    })),
  ];
};
