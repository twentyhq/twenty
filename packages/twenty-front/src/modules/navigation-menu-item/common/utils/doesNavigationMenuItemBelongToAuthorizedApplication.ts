import { isDefined } from 'twenty-shared/utils';

import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const doesNavigationMenuItemBelongToAuthorizedApplication =
  (unauthorizedApplicationIds: Set<string>) =>
  (item: Pick<NavigationMenuItem, 'applicationId'>) =>
    !isDefined(item.applicationId) ||
    !unauthorizedApplicationIds.has(item.applicationId);
