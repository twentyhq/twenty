import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

const { attachment, company, opportunity, person, workspaceMember } =
  STANDARD_OBJECTS;

export const INBOX_RELATION_FIELD_NAME_BY_UNIVERSAL_IDENTIFIER: Partial<
  Record<string, string>
> = {
  [attachment.fields.targetInboxThread.universalIdentifier]:
    'targetInboxThread',
  [person.fields.inboxThreadTargets.universalIdentifier]:
    'inboxThreadTargets',
  [company.fields.inboxThreadTargets.universalIdentifier]:
    'inboxThreadTargets',
  [opportunity.fields.inboxThreadTargets.universalIdentifier]:
    'inboxThreadTargets',
  [workspaceMember.fields.inboxThreads.universalIdentifier]: 'inboxThreads',
  [workspaceMember.fields.inboxThreadParticipants.universalIdentifier]:
    'inboxThreadParticipants',
  [workspaceMember.fields.assignedInboxThreads.universalIdentifier]:
    'assignedInboxThreads',
  [workspaceMember.fields.inboxMessages.universalIdentifier]: 'inboxMessages',
  [workspaceMember.fields.inboxMessageReactions.universalIdentifier]:
    'inboxMessageReactions',
};
