import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { PageLayoutType } from '~/generated-metadata/graphql';

export const isStandalonePageFullWidthComponentSelector =
  createAtomComponentSelector<boolean>({
    key: 'isStandalonePageFullWidthComponentSelector',
    componentInstanceContext: PageLayoutComponentInstanceContext,
    get:
      ({ instanceId }) =>
      ({ get }) => {
        const pageLayoutPersisted = get(pageLayoutPersistedComponentState, {
          instanceId,
        });

        if (pageLayoutPersisted?.type !== PageLayoutType.STANDALONE_PAGE) {
          return true;
        }

        return pageLayoutPersisted.isFullWidth;
      },
  });
