import { isNull } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

// A destroyed attachment whose target is unknown may have belonged to a restricted message
export const isAttachmentEventVisible = ({
  targetMessageIds,
  fullyVisibleMessageIds,
}: {
  targetMessageIds: (string | null | undefined)[];
  fullyVisibleMessageIds: Set<string>;
}): boolean =>
  targetMessageIds.every(
    (targetMessageId) =>
      isNull(targetMessageId) ||
      (isDefined(targetMessageId) &&
        fullyVisibleMessageIds.has(targetMessageId)),
  );
