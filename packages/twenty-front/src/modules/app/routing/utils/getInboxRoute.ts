import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const getInboxRoute = (pathname: string) => {
  const legacyInbox = matchPath(AppPath.AiChatInbox, pathname);

  if (isDefined(legacyInbox)) {
    return { threadId: legacyInbox.params.threadId };
  }

  if (isMatchingPathname(pathname, INBOX_RECORD_INDEX_PATH)) {
    return { threadId: undefined };
  }

  const record = matchPath(AppPath.RecordShowPage, pathname);

  if (
    record?.params.objectNameSingular === StandardObjectNameSingular.InboxThread
  ) {
    return { threadId: record.params.objectRecordId };
  }
};
