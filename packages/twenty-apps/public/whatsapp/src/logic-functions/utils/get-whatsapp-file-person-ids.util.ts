import { type IngestMessageParticipant } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

// Files land on the contact who sent them, or on the single recipient of a file
// the user sent: copying a group send onto every member would flood their records
export const getWhatsappFilePersonIds = ({
  participants,
  channelHandle,
}: {
  participants: IngestMessageParticipant[];
  channelHandle: string;
}): string[] => {
  const sender = participants.find(({ role }) => role === 'FROM');

  if (!isDefined(sender)) {
    return [];
  }

  if (sender.handle !== channelHandle) {
    return isDefined(sender.personId) ? [sender.personId] : [];
  }

  const recipients = participants.filter(
    ({ role, handle }) => role !== 'FROM' && handle !== channelHandle,
  );

  return recipients.length === 1 && isDefined(recipients[0].personId)
    ? [recipients[0].personId]
    : [];
};
