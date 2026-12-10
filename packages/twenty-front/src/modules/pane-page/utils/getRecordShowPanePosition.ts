import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPaneRecordShowRecordIdByPanePosition } from '@/pane-page/utils/getPaneRecordShowRecordIdByPanePosition';

export const getRecordShowPanePosition = ({
  pathname,
  recordId,
}: {
  pathname: string;
  recordId: string;
}): PanePosition | undefined => {
  const recordIdByPanePosition =
    getPaneRecordShowRecordIdByPanePosition(pathname);

  if (recordIdByPanePosition.first === recordId) {
    return 'first';
  }

  if (recordIdByPanePosition.second === recordId) {
    return 'second';
  }

  return undefined;
};
