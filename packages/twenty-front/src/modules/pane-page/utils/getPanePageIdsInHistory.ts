import { isDefined } from 'twenty-shared/utils';

import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';

export const getPanePageIdsInHistory = ({
  entries,
}: Pick<PanePageHistory, 'entries'>) =>
  entries
    .flatMap(({ panePageIds }) => [panePageIds.first, panePageIds.second])
    .filter(isDefined);
