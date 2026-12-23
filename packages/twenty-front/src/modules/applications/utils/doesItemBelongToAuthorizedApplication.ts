import { isDefined } from 'twenty-shared/utils';

export const doesItemBelongToAuthorizedApplication =
  (unauthorizedApplicationIds: Set<string>) =>
  (item: { applicationId?: string | null }) =>
    !isDefined(item.applicationId) ||
    !unauthorizedApplicationIds.has(item.applicationId);
