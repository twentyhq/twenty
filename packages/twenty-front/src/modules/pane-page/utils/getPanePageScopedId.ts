import { PANE_PAGE_SCOPED_ID_SEPARATOR } from '@/pane-page/constants/PanePageScopedIdSeparator';

export const getPanePageScopedId = ({
  id,
  panePageId,
}: {
  id: string;
  panePageId: string;
}) => `${id}${PANE_PAGE_SCOPED_ID_SEPARATOR}${panePageId}`;
