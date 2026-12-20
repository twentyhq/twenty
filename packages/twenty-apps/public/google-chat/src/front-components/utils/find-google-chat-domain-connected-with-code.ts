import { GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS } from 'src/logic-functions/constants/google-chat-connect-code-lifetime-ms';
import { type GoogleChatConnectedDomain } from 'src/logic-functions/types/google-chat-connected-domain.type';

// A new code replaces the previous one, so whatever connected after a code was created used that code
export const findGoogleChatDomainConnectedWithCode = ({
  connectedDomains,
  connectCodeExpiresAtMs,
}: {
  connectedDomains: GoogleChatConnectedDomain[];
  connectCodeExpiresAtMs: number;
}) => {
  const connectCodeCreatedAtMs =
    connectCodeExpiresAtMs - GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS;

  return connectedDomains.find(
    ({ connectedAt }) => Date.parse(connectedAt) >= connectCodeCreatedAtMs,
  );
};
