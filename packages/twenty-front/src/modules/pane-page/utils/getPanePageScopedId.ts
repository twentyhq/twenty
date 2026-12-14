import { isDefined } from 'twenty-shared/utils';

import { PANE_PAGE_SCOPED_ID_SEPARATOR } from '@/pane-page/constants/PanePageScopedIdSeparator';

export const getPanePageScopedId = ({
  id,
  panePageId,
}: {
  id: string;
  panePageId: string | null;
}) =>
  isDefined(panePageId)
    ? `${id}${PANE_PAGE_SCOPED_ID_SEPARATOR}${panePageId}`
    : id;
