import { isDefined } from 'twenty-shared/utils';

import { getInboxRouteParams } from '@/ai-chat/utils/getInboxRouteParams';

export const isInboxPath = (pathname: string) =>
  isDefined(getInboxRouteParams(pathname));
