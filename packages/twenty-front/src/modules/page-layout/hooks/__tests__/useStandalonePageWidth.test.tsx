import {
  PAGE_LAYOUT_TEST_INSTANCE_ID,
  PageLayoutTestWrapper,
} from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { useStandalonePageWidth } from '@/page-layout/hooks/useStandalonePageWidth';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { renderHook } from '@testing-library/react';
import { createStore } from 'jotai';
import { type ReactNode } from 'react';
import { PageLayoutType, PageLayoutWidth } from '~/generated-metadata/graphql';

const renderWidth = ({
  type,
  width,
}: {
  type: PageLayoutType;
  width: PageLayoutWidth;
}) => {
  const store = createStore();

  store.set(
    pageLayoutPersistedComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
    }),
    {
      applicationId: 'application-id-mock',
      __typename: 'PageLayout',
      id: PAGE_LAYOUT_TEST_INSTANCE_ID,
      name: 'Page',
      type,
      isSystemSideEffect: false,
      isFirstTabPinned: false,
      width,
      objectMetadataId: null,
      universalIdentifier: '20202020-0000-0000-0000-000000000001',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deletedAt: null,
      tabs: [],
      defaultTabToFocusOnMobileAndSidePanelId: null,
    },
  );

  const wrapper = ({ children }: { children: ReactNode }) => (
    <PageLayoutTestWrapper store={store} layoutType={type}>
      {children}
    </PageLayoutTestWrapper>
  );

  return renderHook(() => useStandalonePageWidth(), { wrapper }).result.current;
};

describe('useStandalonePageWidth', () => {
  it('should return the stored width on a standalone page', () => {
    expect(
      renderWidth({
        type: PageLayoutType.STANDALONE_PAGE,
        width: PageLayoutWidth.NARROW,
      }),
    ).toBe(PageLayoutWidth.NARROW);
  });

  it('should stay full width on other page layout types', () => {
    expect(
      renderWidth({
        type: PageLayoutType.RECORD_PAGE,
        width: PageLayoutWidth.NARROW,
      }),
    ).toBe(PageLayoutWidth.FULL);
  });
});
