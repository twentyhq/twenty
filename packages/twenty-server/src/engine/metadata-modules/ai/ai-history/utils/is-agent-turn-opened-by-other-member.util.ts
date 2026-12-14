import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const isAgentTurnOpenedByOtherMember = ({
  createdBy,
  workspaceMemberId,
  applicationId,
}: {
  createdBy: Pick<ActorMetadata, 'workspaceMemberId' | 'context'>;
  workspaceMemberId: string | undefined;
  applicationId?: string;
}): boolean => {
  if (!isDefined(createdBy.workspaceMemberId)) {
    return false;
  }

  const isOpenedByReadingApplication =
    isDefined(applicationId) &&
    createdBy.context?.applicationId === applicationId;

  if (!isDefined(workspaceMemberId)) {
    return !isOpenedByReadingApplication;
  }

  return (
    createdBy.workspaceMemberId !== workspaceMemberId ||
    (isDefined(applicationId) && !isOpenedByReadingApplication)
  );
};
