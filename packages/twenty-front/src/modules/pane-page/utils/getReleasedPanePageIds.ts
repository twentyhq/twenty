import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';
import { getPanePageIdsInHistory } from '@/pane-page/utils/getPanePageIdsInHistory';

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
