import { isDefined } from 'twenty-shared/utils';

import { matchInboxPath } from '@/ai-chat/utils/matchInboxPath';

export const isInboxPath = ({
  pathname,
  shouldUseInboxRecordRoutes,
}: {
  pathname: string;
  shouldUseInboxRecordRoutes: boolean;
}) => isDefined(matchInboxPath({ pathname, shouldUseInboxRecordRoutes }));
