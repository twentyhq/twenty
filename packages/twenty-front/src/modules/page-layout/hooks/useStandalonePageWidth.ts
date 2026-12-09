import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { useLocation } from 'react-router-dom';
import { PageLayoutWidth } from 'twenty-shared/types';
import { PageLayoutType } from '~/generated-metadata/graphql';

const PROTOTYPE_WIDTH_SEARCH_PARAM = 'pageLayoutWidth';

const isPageLayoutWidth = (value: string | null): value is PageLayoutWidth =>
  value !== null &&
  Object.values<string>(PageLayoutWidth).includes(value);

// PROTOTYPE (TWE-94): the server does not store `width` yet, so the value an app
// declares in definePageLayout is simulated with `?pageLayoutWidth=REGULAR|FULL`.
// The real version reads `currentPageLayout.width`.
export const useStandalonePageWidth = (): PageLayoutWidth | null => {
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const location = useLocation();

  if (currentPageLayout.type !== PageLayoutType.STANDALONE_PAGE) {
    return null;
  }

  const simulatedWidth = new URLSearchParams(location.search).get(
    PROTOTYPE_WIDTH_SEARCH_PARAM,
  );

  return isPageLayoutWidth(simulatedWidth) ? simulatedWidth : null;
};
