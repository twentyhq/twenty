import { isDefined } from 'twenty-shared/utils';

import { getPanePageScopedId } from '@/pane-page/utils/getPanePageScopedId';
import { PageFocusId } from '@/types/PageFocusId';

export const getRecordIndexFocusId = ({
  panePageId,
}: {
  panePageId: string | null;
}): string =>
  isDefined(panePageId)
    ? getPanePageScopedId({ id: PageFocusId.RecordIndex, panePageId })
    : PageFocusId.RecordIndex;
