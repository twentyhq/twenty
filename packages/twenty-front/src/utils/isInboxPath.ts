import { isDefined } from 'twenty-shared/utils';

import { getInboxRoute } from '@/app/routing/utils/getInboxRoute';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

export const isInboxPath = (pathname: string) =>
  Object.values(getPanePathnames(pathname)).some(
    (path) => isDefined(path) && isDefined(getInboxRoute(path)),
  );
