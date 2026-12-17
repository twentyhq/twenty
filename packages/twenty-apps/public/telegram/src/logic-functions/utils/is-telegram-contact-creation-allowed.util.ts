import { type TelegramContactAutoCreationPolicy } from 'src/types/telegram-contact-auto-creation-policy.type';

export const isTelegramContactCreationAllowed = ({
  policy,
  hasUserSentMessage,
}: {
  policy: TelegramContactAutoCreationPolicy;
  hasUserSentMessage: boolean;
}): boolean =>
  policy === 'SENT_AND_RECEIVED' || (policy === 'SENT' && hasUserSentMessage);
