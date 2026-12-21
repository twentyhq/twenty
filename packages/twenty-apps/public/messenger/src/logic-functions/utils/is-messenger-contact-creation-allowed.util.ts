import { type MessengerContactAutoCreationPolicy } from 'src/types/messenger-contact-auto-creation-policy.type';

export const isMessengerContactCreationAllowed = ({
  policy,
  hasUserSentMessage,
}: {
  policy: MessengerContactAutoCreationPolicy;
  hasUserSentMessage: boolean;
}): boolean =>
  policy === 'SENT_AND_RECEIVED' || (policy === 'SENT' && hasUserSentMessage);
