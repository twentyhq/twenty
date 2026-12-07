import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type TimelineActivity } from '@/activities/timeline-activities/types/TimelineActivity';
import { type CurrentWorkspaceMember } from '@/auth/states/currentWorkspaceMemberState';
import { FieldActorSource } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type TimelineActivityAuthor = {
  workspaceMember?: Pick<
    TimelineActivity['workspaceMember'],
    'id' | 'name'
  > | null;
  createdBy?: TimelineActivity['createdBy'];
};

export const getTimelineActivityAuthorFullName = ({
  event,
  currentWorkspaceMember,
}: {
  event: TimelineActivityAuthor;
  currentWorkspaceMember: Pick<CurrentWorkspaceMember, 'id'>;
}) => {
  if (isDefined(event.workspaceMember)) {
    return currentWorkspaceMember.id === event.workspaceMember.id
      ? t`You`
      : `${event.workspaceMember.name.firstName} ${event.workspaceMember.name.lastName}`;
  }

  // Older activities carry a default MANUAL "System" actor that names no one
  if (
    isDefined(event.createdBy) &&
    event.createdBy.source !== FieldActorSource.MANUAL &&
    isNonEmptyString(event.createdBy.name)
  ) {
    return event.createdBy.name;
  }

  return 'Twenty';
};
