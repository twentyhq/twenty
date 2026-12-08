import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

export const INBOX_PERSONAL_SUMMARY_VIEWS = [
  {
    viewName: 'open',
    universalIdentifier:
      STANDARD_OBJECTS.agentChatThread.views.open.universalIdentifier,
  },
  {
    viewName: 'needsInput',
    universalIdentifier:
      STANDARD_OBJECTS.agentChatThread.views.needsInput.universalIdentifier,
  },
  {
    viewName: 'mentions',
    universalIdentifier:
      STANDARD_OBJECTS.agentChatThread.views.mentions.universalIdentifier,
  },
  {
    viewName: 'assignedToMe',
    universalIdentifier:
      STANDARD_OBJECTS.agentChatThread.views.assignedToMe.universalIdentifier,
  },
] as const;
