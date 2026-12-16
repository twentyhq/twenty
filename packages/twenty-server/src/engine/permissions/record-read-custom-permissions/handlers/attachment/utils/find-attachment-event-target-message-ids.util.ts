import { isNonEmptyString, isNull } from '@sniptt/guards';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { isPlainObject } from 'twenty-shared/utils';

// undefined when a snapshot does not carry the target, because the reader's role cannot read that field
export const findAttachmentEventTargetMessageIds = (
  event: ObjectRecordEvent,
): (string | null | undefined)[] => {
  const { properties } = event;

  return [
    'before' in properties ? properties.before : undefined,
    'after' in properties ? properties.after : undefined,
  ]
    .filter(isPlainObject)
    .map(({ targetMessageId }) =>
      isNonEmptyString(targetMessageId) || isNull(targetMessageId)
        ? targetMessageId
        : undefined,
    );
};
