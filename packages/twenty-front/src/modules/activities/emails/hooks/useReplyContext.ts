import { useMemo } from 'react';

import { useEmailThread } from '@/activities/emails/hooks/useEmailThread';
import {
  type ReplyContext,
  type ReplyContextReady,
} from '@/activities/emails/types/ReplyContext';
import { getReplyAllRecipients } from '@/activities/emails/utils/getReplyAllRecipients';
import { getForwardedEmailBody } from '@/activities/emails/utils/getForwardedEmailBody';
import { getPrefixedEmailSubject } from '@/activities/emails/utils/getPrefixedEmailSubject';
import { getReplyToRecipients } from '@/activities/emails/utils/getReplyToRecipients';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

export type { ReplyContext, ReplyContextReady };

export const useReplyContext = (
  threadId: string | null,
): ReplyContext | null => {
  const {
    messages,
    connectedAccountId,
    connectedAccountHandle,
    connectedAccountProvider,
    messageChannelHandle,
    messageChannelLoading,
    threadLoading,
  } = useEmailThread(threadId);

  return useMemo(() => {
    if (
      !isDefined(connectedAccountId) ||
      !isDefined(connectedAccountProvider)
    ) {
      if (messageChannelLoading || threadLoading) {
        return { loading: true };
      }

      return null;
    }

    const sentMessages = messages.filter((message) => !message.isDraft);
    const lastSentMessage = sentMessages[sentMessages.length - 1];

    if (!isDefined(lastSentMessage)) {
      if (messages.length === 0) {
        return null;
      }

      return {
        loading: false,
        to: '',
        replyAll: null,
        forward: null,
        subject: '',
        inReplyTo: '',
        connectedAccountId,
        connectedAccountProvider,
        messageChannelHandle,
      };
    }

    const replyTo = getReplyToRecipients({
      message: lastSentMessage,
      connectedAccountHandle,
    });

    const rawSubject = lastSentMessage.subject ?? '';
    const subject = getPrefixedEmailSubject({
      subject: rawSubject,
      prefix: doNotTranslate('Re: '),
    });
    const forwardSubject = getPrefixedEmailSubject({
      subject: rawSubject,
      prefix: doNotTranslate('Fwd: '),
    });

    return {
      loading: false,
      to: replyTo,
      replyAll: getReplyAllRecipients({
        message: lastSentMessage,
        connectedAccountHandle,
      }),
      forward: {
        subject: forwardSubject,
        body: getForwardedEmailBody(lastSentMessage),
      },
      subject,
      inReplyTo: lastSentMessage.headerMessageId ?? '',
      connectedAccountId,
      connectedAccountProvider,
      messageChannelHandle,
    };
  }, [
    messages,
    connectedAccountId,
    connectedAccountHandle,
    connectedAccountProvider,
    messageChannelHandle,
    messageChannelLoading,
    threadLoading,
  ]);
};
