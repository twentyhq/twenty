import { PageLayoutWidth } from '~/generated-metadata/graphql';

export const STANDALONE_PAGE_MAX_WIDTH: Record<PageLayoutWidth, number | null> =
  {
    [PageLayoutWidth.NARROW]: 720,
    [PageLayoutWidth.FULL]: null,
  };
