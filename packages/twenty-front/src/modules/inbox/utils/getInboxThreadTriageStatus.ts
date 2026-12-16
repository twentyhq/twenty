import { type InboxThreadStatus } from 'twenty-shared/ai';

const TRIAGE_STATUS_BY_SCOPE = {
  INBOX: 'open',
  SNOOZED: 'snoozed',
  ARCHIVED: 'done',
} as const;

export const getInboxThreadTriageStatus = ({
  hasAiPermission,
  isInboxEnabled,
  areParticipantsLoaded,
  scope,
}: {
  hasAiPermission: boolean;
  isInboxEnabled: boolean;
  areParticipantsLoaded: boolean;
  scope: InboxThreadStatus['scope'];
}) => {
  if (
    !hasAiPermission ||
    !isInboxEnabled ||
    !areParticipantsLoaded ||
    scope === 'NONE'
  ) {
    return undefined;
  }

  return TRIAGE_STATUS_BY_SCOPE[scope];
};
