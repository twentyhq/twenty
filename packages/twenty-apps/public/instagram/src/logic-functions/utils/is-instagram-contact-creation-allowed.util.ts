import { type InstagramContactAutoCreationPolicy } from 'src/types/instagram-contact-auto-creation-policy.type';

export const isInstagramContactCreationAllowed = ({
  policy,
  hasUserSentMessage,
}: {
  policy: InstagramContactAutoCreationPolicy;
  hasUserSentMessage: boolean;
}): boolean =>
  policy === 'SENT_AND_RECEIVED' || (policy === 'SENT' && hasUserSentMessage);
