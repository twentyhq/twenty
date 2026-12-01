import { AppPath } from 'twenty-shared/types';

export const getInboxThreadUrl = ({
  frontendUrl,
  threadId,
}: {
  frontendUrl: string;
  threadId: string;
}): string =>
  `${frontendUrl.replace(/\/$/, '')}${AppPath.AiChatInbox.replace(
    ':threadId?',
    encodeURIComponent(threadId),
  )}`;
