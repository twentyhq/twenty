import { isDefined } from 'twenty-shared/utils';

import { PageFocusId } from '@/types/PageFocusId';

export const getRecordIndexFocusId = ({
  panePageId,
}: {
  panePageId: string | null;
}): string =>
  isDefined(panePageId)
    ? `${PageFocusId.RecordIndex}-${panePageId}`
    : PageFocusId.RecordIndex;
