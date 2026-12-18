import { isDefined } from 'twenty-shared/utils';

import { getInboxRoute } from '@/app/routing/utils/getInboxRoute';

export const isInboxPath = (pathname: string) =>
  isDefined(getInboxRoute(pathname));
