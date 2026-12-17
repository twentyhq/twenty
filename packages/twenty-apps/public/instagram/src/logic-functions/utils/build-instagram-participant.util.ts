import { type IngestMessageParticipant } from 'twenty-sdk/logic-function';

import { type InstagramCounterpart } from 'src/logic-functions/types/instagram-counterpart.type';
import { getInstagramUserName } from 'src/logic-functions/utils/get-instagram-user-name.util';

export const buildInstagramParticipant = ({
  role,
  counterpart: { user, handle },
}: {
  role: IngestMessageParticipant['role'];
  counterpart: InstagramCounterpart;
}): IngestMessageParticipant => ({
  role,
  handle,
  displayName: getInstagramUserName(user) || undefined,
});
