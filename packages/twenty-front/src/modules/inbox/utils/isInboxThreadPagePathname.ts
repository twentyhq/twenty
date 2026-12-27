import { matchPath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';

import { isInboxPath } from '~/utils/isInboxPath';

export const isInboxThreadPagePathname = (pathname: string) =>
  isInboxPath(pathname) ||
  matchPath(AppPath.RecordShowPage, pathname)?.params.objectNameSingular ===
    StandardObjectNameSingular.InboxThread;
