import {
  PAGE_LAYOUT_TEST_INSTANCE_ID,
  PageLayoutTestWrapper,
} from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { useIsStandalonePageFullWidth } from '@/page-layout/hooks/useIsStandalonePageFullWidth';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { renderHook } from '@testing-library/react';
import { createStore } from 'jotai';
import { type ReactNode } from 'react';
import { PageLayoutType } from '~/generated-metadata/graphql';

const renderIsFullWidth = ({
  type,
  isFullWidth,
}: {
  type: PageLayoutType;
  isFullWidth: boolean;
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
      isFullWidth,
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

  return renderHook(() => useIsStandalonePageFullWidth(), { wrapper }).result
    .current;
};

describe('useIsStandalonePageFullWidth', () => {
  it('should return the stored value on a standalone page', () => {
    expect(
      renderIsFullWidth({
        type: PageLayoutType.STANDALONE_PAGE,
        isFullWidth: false,
      }),
    ).toBe(false);
  });

  it('should stay full width on other page layout types', () => {
    expect(
      renderIsFullWidth({
        type: PageLayoutType.RECORD_PAGE,
        isFullWidth: false,
      }),
    ).toBe(true);
  });
});
