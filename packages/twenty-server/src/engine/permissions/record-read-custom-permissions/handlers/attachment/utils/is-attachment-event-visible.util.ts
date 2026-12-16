import { isNull } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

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
