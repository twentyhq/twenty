import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { PageLayoutType } from '~/generated-metadata/graphql';

export const useIsStandalonePageFullWidth = (): boolean => {
  const pageLayoutPersisted = useAtomComponentStateValue(
    pageLayoutPersistedComponentState,
  );

  if (pageLayoutPersisted?.type !== PageLayoutType.STANDALONE_PAGE) {
    return true;
  }

  return pageLayoutPersisted.isFullWidth;
};
