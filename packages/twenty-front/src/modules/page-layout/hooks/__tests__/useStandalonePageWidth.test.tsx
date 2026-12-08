import {
  PAGE_LAYOUT_TEST_INSTANCE_ID,
  PageLayoutTestWrapper,
} from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { useStandalonePageWidth } from '@/page-layout/hooks/useStandalonePageWidth';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { renderHook } from '@testing-library/react';
import { createStore } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { PageLayoutWidth } from 'twenty-shared/types';
import { PageLayoutType } from '~/generated-metadata/graphql';

const renderWidth = ({
  type,
  search,
}: {
  type: PageLayoutType;
  search: string;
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
    <MemoryRouter initialEntries={[`/page${search}`]}>
      <PageLayoutTestWrapper store={store} layoutType={type}>
        {children}
      </PageLayoutTestWrapper>
    </MemoryRouter>
  );

  return renderHook(() => useStandalonePageWidth(), { wrapper }).result.current;
};

describe('useStandalonePageWidth', () => {
  it('should return the declared width on a standalone page', () => {
    expect(
      renderWidth({
        type: PageLayoutType.STANDALONE_PAGE,
        search: '?pageLayoutWidth=REGULAR',
      }),
    ).toBe(PageLayoutWidth.REGULAR);
  });

  it('should return null when no width is declared', () => {
    expect(
      renderWidth({ type: PageLayoutType.STANDALONE_PAGE, search: '' }),
    ).toBeNull();
  });

  it('should ignore the width on other page layout types', () => {
    expect(
      renderWidth({
        type: PageLayoutType.RECORD_PAGE,
        search: '?pageLayoutWidth=REGULAR',
      }),
    ).toBeNull();
  });
});
