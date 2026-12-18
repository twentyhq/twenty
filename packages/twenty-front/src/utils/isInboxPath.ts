import { isDefined } from 'twenty-shared/utils';

import { getInboxRoute } from '@/ai-chat/utils/getInboxRoute';

export const isInboxPath = (pathname: string) =>
  isDefined(getInboxRoute(pathname));
