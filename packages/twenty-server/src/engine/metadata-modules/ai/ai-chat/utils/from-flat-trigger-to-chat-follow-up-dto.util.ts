import { isDefined } from 'twenty-shared/utils';

import { type ChatFollowUpDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/chat-follow-up.dto';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';

export const fromFlatTriggerToChatFollowUpDto = (
  flatTrigger: FlatTrigger,
): ChatFollowUpDTO => ({
  id: flatTrigger.id,
  instructions: flatTrigger.targetSettings?.instructions ?? '',
  runsOnceAt: isFlatTriggerOfType(flatTrigger, 'ONCE')
    ? new Date(flatTrigger.universalSettings.at)
    : null,
  cronPattern: isFlatTriggerOfType(flatTrigger, 'CRON')
    ? flatTrigger.universalSettings.pattern
    : null,
  expiresAt: isDefined(flatTrigger.expiresAt)
    ? new Date(flatTrigger.expiresAt)
    : null,
});
