import { isDefined } from 'twenty-shared/utils';

import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';

const getPanePageIdsInHistory = ({
  entries,
}: Pick<PanePageHistory, 'entries'>) =>
  entries
    .flatMap(({ panePageIds }) => [panePageIds.first, panePageIds.second])
    .filter(isDefined);

export const getReleasedPanePageIds = ({
  previousPanePageHistory,
  panePageHistory,
}: {
  previousPanePageHistory: Pick<PanePageHistory, 'entries'>;
  panePageHistory: Pick<PanePageHistory, 'entries'>;
}) => {
  const remainingPanePageIds = new Set(
    getPanePageIdsInHistory(panePageHistory),
  );

  return [...new Set(getPanePageIdsInHistory(previousPanePageHistory))].filter(
    (panePageId) => !remainingPanePageIds.has(panePageId),
  );
};
