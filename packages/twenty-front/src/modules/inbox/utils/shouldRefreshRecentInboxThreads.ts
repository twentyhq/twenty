import { type InboxThreadConversationType } from 'twenty-shared/ai';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type ObjectRecordOperation } from '@/object-record/types/ObjectRecordOperation';

export const shouldRefreshRecentInboxThreads = ({
  operation,
  threadIds,
  conversationType,
}: {
  operation: ObjectRecordOperation;
  threadIds: string[];
  conversationType?: InboxThreadConversationType;
}) => {
  const matches = (type?: InboxThreadConversationType) =>
    !isDefined(conversationType) ||
    !isDefined(type) ||
    type === conversationType;

  const { type } = operation;

  switch (type) {
    case 'delete-one':
    case 'delete-many':
      return false;
    case 'create-one':
      return matches(operation.createdRecord.conversationType);
    case 'update-one':
    case 'update-many': {
      const updates =
        type === 'update-one'
          ? [operation.result.updateInput]
          : operation.result.updateInputs;

      return updates.some(
        ({ recordId, updatedRecord }) =>
          !threadIds.includes(recordId) &&
          matches(updatedRecord?.conversationType),
      );
    }
    case 'create-many':
    case 'restore-one':
    case 'restore-many':
    case 'merge-records':
    case 'destroy-one':
    case 'destroy-many':
      return true;
    default:
      return assertUnreachable(type);
  }
};
