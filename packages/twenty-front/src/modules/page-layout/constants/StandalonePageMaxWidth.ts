import { PageLayoutWidth } from 'twenty-shared/types';

// PROTOTYPE (TWE-94): values owned by Twenty rather than by each app.
// One line per width: a new format is a new enum value and its entry here.
// `null` means no limit: the content fills the page.
export const STANDALONE_PAGE_MAX_WIDTH: Record<PageLayoutWidth, number | null> =
  {
    [PageLayoutWidth.REGULAR]: 720,
    [PageLayoutWidth.FULL]: null,
  };
