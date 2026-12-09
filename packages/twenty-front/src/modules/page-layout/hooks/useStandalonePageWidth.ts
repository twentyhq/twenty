import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { PageLayoutType, PageLayoutWidth } from '~/generated-metadata/graphql';

export const useStandalonePageWidth = (): PageLayoutWidth => {
  const pageLayoutPersisted = useAtomComponentStateValue(
    pageLayoutPersistedComponentState,
  );

  if (pageLayoutPersisted?.type !== PageLayoutType.STANDALONE_PAGE) {
    return PageLayoutWidth.FULL;
  }

  return pageLayoutPersisted.width;
};
