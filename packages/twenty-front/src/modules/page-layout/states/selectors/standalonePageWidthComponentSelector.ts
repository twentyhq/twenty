import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { PageLayoutType, PageLayoutWidth } from '~/generated-metadata/graphql';

export const standalonePageWidthComponentSelector =
  createAtomComponentSelector<PageLayoutWidth>({
    key: 'standalonePageWidthComponentSelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId }) =>
      ({ get }) => {
        const pageLayoutPersisted = get(pageLayoutPersistedComponentState, {
          instanceId,
        });

        if (pageLayoutPersisted?.type !== PageLayoutType.STANDALONE_PAGE) {
          return PageLayoutWidth.FULL;
        }

        return pageLayoutPersisted.width;
      },
  });
