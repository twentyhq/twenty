import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { MessageChannelVisibility } from 'twenty-shared/types';

export const getTimelineThreadVisibility = ({
  subject,
  lastMessageBody,
}: {
  subject: string;
  lastMessageBody: string;
}): MessageChannelVisibility => {
  if (subject === FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED) {
    return MessageChannelVisibility.METADATA;
  }

  if (lastMessageBody === FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED) {
    return MessageChannelVisibility.SUBJECT;
  }

  return MessageChannelVisibility.SHARE_EVERYTHING;
};
