import { PANE_PAGE_SCOPED_ID_SEPARATOR } from '@/pane-page/constants/PanePageScopedIdSeparator';

export const isPanePageScopedId = ({
  id,
  panePageId,
}: {
  id: string;
  panePageId: string;
}) => id.includes(`${PANE_PAGE_SCOPED_ID_SEPARATOR}${panePageId}`);
