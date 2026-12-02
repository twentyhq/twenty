import { render } from '@testing-library/react';
import { createStore } from 'jotai';

import { PageLayoutInitializationQueryEffect } from '@/page-layout/components/PageLayoutInitializationQueryEffect';
import { PageLayoutTestWrapper } from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { useBasePageLayout } from '@/page-layout/hooks/useBasePageLayout';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { isDashboardInEditModeFamilySelector } from '@/page-layout/states/selectors/isDashboardInEditModeFamilySelector';
import {
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { PageLayoutType } from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';

jest.mock('@/page-layout/hooks/useBasePageLayout');

describe('PageLayoutInitializationQueryEffect', () => {
  it.each([
    { name: 'empty', widgets: [] },
    { name: 'populated', widgets: [makeWidget('existing-widget', 0)] },
  ])(
    'preserves the current edit when a second copy of a $name dashboard initializes',
    ({ widgets }) => {
      const store = createStore();
      const pageLayoutId = 'sales-dashboard';
      const editMode =
        isDashboardInEditModeFamilySelector.selectorFamily(pageLayoutId);
      const editingWidgetId =
        pageLayoutEditingWidgetIdComponentState.atomFamily({
          instanceId: pageLayoutId,
        });
      store.set(editMode, true);
      store.set(editingWidgetId, 'unsaved-widget');
      jest.mocked(useBasePageLayout).mockReturnValue({
        id: pageLayoutId,
        applicationId: 'application',
        createdAt: MOCKED_DATE,
        updatedAt: MOCKED_DATE,
        isFirstTabPinned: false,
        isSystemSideEffect: false,
        name: 'Sales',
        tabs: [makeTab('tab-1', widgets)],
        type: PageLayoutType.DASHBOARD,
        universalIdentifier: pageLayoutId,
      });

      render(
        <PageLayoutTestWrapper store={store} instanceId="side-panel-dashboard">
          <PageLayoutInitializationQueryEffect pageLayoutId={pageLayoutId} />
        </PageLayoutTestWrapper>,
      );

      expect(store.get(editMode)).toBe(true);
      expect(store.get(editingWidgetId)).toBe('unsaved-widget');
    },
  );
});
