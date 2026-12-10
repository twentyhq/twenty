import { createStore } from 'jotai';

import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { isStandalonePageFullWidthComponentSelector } from '@/page-layout/states/selectors/isStandalonePageFullWidthComponentSelector';
import { PageLayoutType } from '~/generated-metadata/graphql';

const INSTANCE_ID = 'page-layout-instance';

const getIsFullWidth = ({
  type,
  isFullWidth,
}: {
  type: PageLayoutType;
  isFullWidth: boolean;
}) => {
  const store = createStore();

  store.set(
    pageLayoutPersistedComponentState.atomFamily({ instanceId: INSTANCE_ID }),
    {
      applicationId: 'application-id-mock',
      __typename: 'PageLayout',
      id: INSTANCE_ID,
      name: 'Page',
      type,
      isSystemSideEffect: false,
      isFirstTabPinned: false,
      isFullWidth,
      objectMetadataId: null,
      universalIdentifier: '20202020-0000-0000-0000-000000000001',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      deletedAt: null,
      tabs: [],
      defaultTabToFocusOnMobileAndSidePanelId: null,
    },
  );

  return store.get(
    isStandalonePageFullWidthComponentSelector.selectorFamily({
      instanceId: INSTANCE_ID,
    }),
  );
};

describe('isStandalonePageFullWidthComponentSelector', () => {
  it('should return the stored value on a standalone page', () => {
    expect(
      getIsFullWidth({
        type: PageLayoutType.STANDALONE_PAGE,
        isFullWidth: false,
      }),
    ).toBe(false);
  });

  it('should stay full width on other page layout types', () => {
    expect(
      getIsFullWidth({ type: PageLayoutType.RECORD_PAGE, isFullWidth: false }),
    ).toBe(true);
  });

  it('should be full width before the page layout is loaded', () => {
    const store = createStore();

    expect(
      store.get(
        isStandalonePageFullWidthComponentSelector.selectorFamily({
          instanceId: INSTANCE_ID,
        }),
      ),
    ).toBe(true);
  });
});
