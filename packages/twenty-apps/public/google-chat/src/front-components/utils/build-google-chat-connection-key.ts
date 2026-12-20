import { type GoogleChatConnectedDomain } from 'src/logic-functions/types/google-chat-connected-domain.type';

export const buildGoogleChatConnectionKey = ({
  domainId,
  connectedAt,
}: GoogleChatConnectedDomain) => `${domainId}:${connectedAt}`;
