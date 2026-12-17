import { createStore } from 'jotai';

import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { standalonePageWidthComponentSelector } from '@/page-layout/states/selectors/standalonePageWidthComponentSelector';
import { PageLayoutType, PageLayoutWidth } from '~/generated-metadata/graphql';

const INSTANCE_ID = 'page-layout-instance';

const getWidth = ({
  type,
  width,
}: {
  type: PageLayoutType;
  width: PageLayoutWidth;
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
      width,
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
    standalonePageWidthComponentSelector.selectorFamily({
      instanceId: INSTANCE_ID,
    }),
  );
};

describe('standalonePageWidthComponentSelector', () => {
  it.each([PageLayoutWidth.NARROW, PageLayoutWidth.WIDE, PageLayoutWidth.FULL])(
    'should return %s when a standalone page stores it',
    (width) => {
      expect(getWidth({ type: PageLayoutType.STANDALONE_PAGE, width })).toBe(
        width,
      );
    },
  );

  it('should stay full on other page layout types', () => {
    expect(
      getWidth({
        type: PageLayoutType.RECORD_PAGE,
        width: PageLayoutWidth.NARROW,
      }),
    ).toBe(PageLayoutWidth.FULL);
  });

  it('should be full before the page layout is loaded', () => {
    const store = createStore();

    expect(
      store.get(
        standalonePageWidthComponentSelector.selectorFamily({
          instanceId: INSTANCE_ID,
        }),
      ),
    ).toBe(PageLayoutWidth.FULL);
  });
});
