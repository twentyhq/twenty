import { type GoogleChatConnectedDomain } from 'src/logic-functions/types/google-chat-connected-domain.type';

export type GoogleChatConnectionStatus = {
  isConfigured: boolean;
  endpointUrl: string;
  connectedDomains: GoogleChatConnectedDomain[];
};
