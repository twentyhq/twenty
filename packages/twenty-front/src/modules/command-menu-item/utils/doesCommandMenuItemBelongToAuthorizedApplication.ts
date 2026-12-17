import { isDefined } from 'twenty-shared/utils';

import { type CommandMenuItemFieldsFragment } from '~/generated-metadata/graphql';

export const doesCommandMenuItemBelongToAuthorizedApplication =
  (unauthorizedApplicationIds: Set<string>) =>
  (item: Pick<CommandMenuItemFieldsFragment, 'applicationId'>) =>
    !isDefined(item.applicationId) ||
    !unauthorizedApplicationIds.has(item.applicationId);
