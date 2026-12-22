import { isDefined } from 'twenty-shared/utils';

import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

export const assertValidInboxSnoozeTimeOrThrow = ({
  action,
  snoozedUntil,
}: {
  action: InboxAction;
  snoozedUntil: Date | null;
}) => {
  if (
    action === InboxAction.SNOOZE &&
    (!isDefined(snoozedUntil) || snoozedUntil.getTime() <= Date.now())
  ) {
    throw new AiException(
      'Snooze time must be in the future',
      AiExceptionCode.INVALID_CHAT_THREAD_SNOOZE_TIME,
    );
  }
};
