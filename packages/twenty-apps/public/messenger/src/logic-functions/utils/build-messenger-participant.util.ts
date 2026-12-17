import { type IngestMessageParticipant } from 'twenty-sdk/logic-function';

import { type MessengerCounterpart } from 'src/logic-functions/types/messenger-counterpart.type';
import { getMessengerUserName } from 'src/logic-functions/utils/get-messenger-user-name.util';

export const buildMessengerParticipant = ({
  role,
  counterpart: { user, handle },
}: {
  role: IngestMessageParticipant['role'];
  counterpart: MessengerCounterpart;
}): IngestMessageParticipant => ({
  role,
  handle,
  displayName: getMessengerUserName(user) || undefined,
});
