import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

// A reader carrying an application only owns the turns that application ran: the member's own ran with full rights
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
