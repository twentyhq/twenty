import { type ConversationSubscriptionDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/conversation-subscription.dto';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';

export const fromFlatTriggerToConversationSubscriptionDto = (
  flatTrigger: FlatTrigger,
): ConversationSubscriptionDTO => ({
  id: flatTrigger.id,
  instructions: flatTrigger.targetSettings?.instructions ?? '',
  runsOnceAt: isFlatTriggerOfType(flatTrigger, 'ONCE')
    ? new Date(flatTrigger.universalSettings.at)
    : null,
  cronPattern: isFlatTriggerOfType(flatTrigger, 'CRON')
    ? flatTrigger.universalSettings.pattern
    : null,
  expiresAt: flatTrigger.expiresAt ? new Date(flatTrigger.expiresAt) : null,
});
