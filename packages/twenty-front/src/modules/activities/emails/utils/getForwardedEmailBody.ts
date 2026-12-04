import { isNonEmptyString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { MessageParticipantRole } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EmailReplyParticipant } from '@/activities/emails/types/EmailReplyParticipant';
import { formatReplyParticipants } from '@/activities/emails/utils/formatReplyParticipants';
import { getUniqueReplyParticipants } from '@/activities/emails/utils/getUniqueReplyParticipants';
import { formatDate } from '~/utils/date-utils';

export const getForwardedEmailBody = (message: {
  subject: string | null;
  text: string;
  receivedAt: string | null;
  messageParticipants: EmailReplyParticipant[];
}): string => {
  const formatParticipantsWithRole = (role: MessageParticipantRole) =>
    formatReplyParticipants(
      getUniqueReplyParticipants({
        participants: message.messageParticipants.filter(
          (participant) => participant.role === role,
        ),
        connectedAccountHandle: null,
      }),
    );

  const headerLines = [
    [
      doNotTranslate('From'),
      formatParticipantsWithRole(MessageParticipantRole.FROM),
    ],
    [
      doNotTranslate('Date'),
      isDefined(message.receivedAt)
        ? formatDate(
            message.receivedAt,
            doNotTranslate('EEE, MMM d, yyyy, HH:mm xxx'),
          )
        : '',
    ],
    [doNotTranslate('Subject'), message.subject ?? ''],
    [
      doNotTranslate('To'),
      formatParticipantsWithRole(MessageParticipantRole.TO),
    ],
    [
      doNotTranslate('Cc'),
      formatParticipantsWithRole(MessageParticipantRole.CC),
    ],
  ]
    .filter(([, value]) => isNonEmptyString(value))
    .map(([name, value]) => `${name}: ${value}`);

  return [
    '',
    doNotTranslate('---------- Forwarded message ---------'),
    ...headerLines,
    '',
    message.text,
  ].join('\n');
};
