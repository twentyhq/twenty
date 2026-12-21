import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { MessageChannelVisibility } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type MessageWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message.workspace-entity';

type TimelineThreadPreview = {
  subject: string;
  lastMessageBody: string;
  visibility: MessageChannelVisibility;
};

const getTimelineThreadVisibility = ({
  hasReadableText,
  hasReadableSubject,
}: {
  hasReadableText: boolean;
  hasReadableSubject: boolean;
}): MessageChannelVisibility => {
  if (hasReadableText) {
    return MessageChannelVisibility.SHARE_EVERYTHING;
  }

  if (hasReadableSubject) {
    return MessageChannelVisibility.SUBJECT;
  }

  return MessageChannelVisibility.METADATA;
};

const getTimelineThreadSubject = ({
  firstReadableSubjectMessage,
  lastReadableTextMessage,
  oldestMessage,
}: {
  firstReadableSubjectMessage?: Pick<MessageWorkspaceEntity, 'subject'>;
  lastReadableTextMessage?: Pick<MessageWorkspaceEntity, 'text'>;
  oldestMessage: Pick<MessageWorkspaceEntity, 'subject'>;
}): string => {
  if (isDefined(firstReadableSubjectMessage)) {
    return firstReadableSubjectMessage.subject ?? '';
  }

  if (isDefined(lastReadableTextMessage)) {
    return '';
  }

  return oldestMessage.subject ?? '';
};

export const getTimelineThreadPreview = ({
  messagesFromNewest,
}: {
  messagesFromNewest: Pick<MessageWorkspaceEntity, 'subject' | 'text'>[];
}): TimelineThreadPreview => {
  const messagesFromOldest = [...messagesFromNewest].reverse();
  const firstReadableSubjectMessage = messagesFromOldest.find(
    ({ subject }) =>
      subject !== FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  );
  const lastReadableTextMessage = messagesFromNewest.find(
    ({ text }) => text !== FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  );

  return {
    subject: getTimelineThreadSubject({
      firstReadableSubjectMessage,
      lastReadableTextMessage,
      oldestMessage: messagesFromOldest[0],
    }),
    lastMessageBody:
      (lastReadableTextMessage ?? messagesFromNewest[0]).text ?? '',
    visibility: getTimelineThreadVisibility({
      hasReadableText: isDefined(lastReadableTextMessage),
      hasReadableSubject: isDefined(firstReadableSubjectMessage),
    }),
  };
};
