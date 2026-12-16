import { isNull } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

// An event only lacks the target when the reader's role hides it, so the file may belong to a restricted message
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
