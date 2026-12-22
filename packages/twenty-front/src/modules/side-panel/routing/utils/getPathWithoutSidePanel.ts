import { createPath, type Path } from 'react-router-dom';

import { SIDE_PANEL_PATH_SEARCH_PARAM } from '@/side-panel/routing/constants/SidePanelPathSearchParam';

export const getPathWithoutSidePanel = ({
  pathname,
  search,
  hash,
}: Pick<Path, 'pathname' | 'search' | 'hash'>) => {
  const searchParams = new URLSearchParams(search);

  searchParams.delete(SIDE_PANEL_PATH_SEARCH_PARAM);

  return createPath({ pathname, search: searchParams.toString(), hash });
};
