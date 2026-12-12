import { type IngestMessageParticipant } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

// A group send would land on every member's record, so only one-to-one sends are copied
export const getWhatsappFilePersonIds = ({
  participants,
  channelHandle,
  isGroupChat,
}: {
  participants: IngestMessageParticipant[];
  channelHandle: string;
  isGroupChat: boolean;
}): string[] => {
  const sender = participants.find(({ role }) => role === 'FROM');

  if (!isDefined(sender)) {
    return [];
  }

  if (sender.handle !== channelHandle) {
    return isDefined(sender.personId) ? [sender.personId] : [];
  }

  if (isGroupChat) {
    return [];
  }

  const recipients = participants.filter(
    ({ role, handle }) => role !== 'FROM' && handle !== channelHandle,
  );

  return recipients.length === 1 && isDefined(recipients[0].personId)
    ? [recipients[0].personId]
    : [];
};
