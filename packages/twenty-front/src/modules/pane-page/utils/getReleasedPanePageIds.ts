import { isDefined } from 'twenty-shared/utils';

import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';

const getPanePageIdsInHistory = ({ entries }: PanePageHistory) =>
  entries
    .flatMap(({ panePageIds }) => [panePageIds.first, panePageIds.second])
    .filter(isDefined);

export const getReleasedPanePageIds = ({
  previousPanePageHistory,
  panePageHistory,
}: {
  previousPanePageHistory: PanePageHistory;
  panePageHistory: PanePageHistory;
}) => {
  const remainingPanePageIds = new Set(
    getPanePageIdsInHistory(panePageHistory),
  );

  return [...new Set(getPanePageIdsInHistory(previousPanePageHistory))].filter(
    (panePageId) => !remainingPanePageIds.has(panePageId),
  );
};
