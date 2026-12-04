import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { createStore } from 'jotai';

import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { PageLayoutContentProvider } from '@/page-layout/contexts/PageLayoutContentContext';
import { PageLayoutTestWrapper } from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { makeWidget } from '@/page-layout/testing/pageLayoutDraftFixtures';
import { WidgetContentRenderer } from '@/page-layout/widgets/components/WidgetContentRenderer';
import { WidgetRenderer } from '@/page-layout/widgets/components/WidgetRenderer';
import { widgetHeaderCountComponentFamilyState } from '@/page-layout/widgets/states/widgetHeaderCountComponentFamilyState';
import { WidgetCardHeaderActionsRenderer } from '@/page-layout/widgets/widget-card/components/WidgetCardHeaderActionsRenderer';
import {
  PageLayoutTabLayoutMode,
  WidgetConfigurationType,
  WidgetType,
} from '~/generated-metadata/graphql';

jest.mock('@/page-layout/hooks/useCurrentPageLayoutOrThrow', () => ({
  useCurrentPageLayoutOrThrow: () => ({
    currentPageLayout: { type: 'DASHBOARD' },
  }),
}));

jest.mock('@/page-layout/widgets/components/WidgetContentRenderer', () => ({
  WidgetContentRenderer: jest.fn(() => <div>Table records</div>),
}));

jest.mock(
  '@/page-layout/widgets/widget-card/components/WidgetCardHeaderActionsRenderer',
  () => ({
    WidgetCardHeaderActionsRenderer: jest.fn(() => (
      <button>Widget action</button>
    )),
  }),
);

jest.mock('@/page-layout/hooks/useDeletePageLayoutWidget', () => ({
  useDeletePageLayoutWidget: () => ({}),
}));
jest.mock('@/side-panel/hooks/useOpenWidgetSettingsInSidePanel', () => ({
  useOpenWidgetSettingsInSidePanel: () => ({}),
}));
jest.mock('@/page-layout/hooks/useIsSideColumnContext', () => ({
  useIsSideColumnContext: () => ({ isSideColumnContext: false }),
}));

const renderWidget = (visibleViewIds: string[]) => {
  const store = createStore();
  store.set(metadataStoreState.atomFamily('views'), {
    current: visibleViewIds.map((id) => ({ id, isActive: true })),
    draft: [],
    status: 'up-to-date',
  });
  store.set(
    widgetHeaderCountComponentFamilyState.atomFamily({
      instanceId: 'layout',
      familyKey: 'widget',
    }),
    42,
  );

  return render(
    <I18nProvider i18n={i18n}>
      <PageLayoutTestWrapper instanceId="layout" store={store}>
        <PageLayoutContentProvider
          value={{
            tabId: 'tab',
            layoutMode: PageLayoutTabLayoutMode.GRID,
            presentation: 'stack',
          }}
        >
          <WidgetRenderer
            widget={{
              ...makeWidget('widget', 0),
              type: WidgetType.RECORD_TABLE,
              configuration: {
                __typename: 'RecordTableConfiguration',
                configurationType: WidgetConfigurationType.RECORD_TABLE,
                viewId: 'view',
              },
            }}
          />
        </PageLayoutContentProvider>
      </PageLayoutTestWrapper>
    </I18nProvider>,
  );
};

describe('WidgetRenderer view availability', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows View unavailable without mounting the record content or header actions', () => {
    renderWidget([]);

    expect(screen.getByText('View unavailable')).toBeVisible();
    expect(screen.queryByText('42')).not.toBeInTheDocument();
    expect(WidgetContentRenderer).not.toHaveBeenCalled();
    expect(WidgetCardHeaderActionsRenderer).not.toHaveBeenCalled();
  });

  it('renders the content and header actions when the view is available', () => {
    renderWidget(['view']);

    expect(screen.getByText('42')).toBeVisible();
    expect(screen.getByText('Table records')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Widget action' })).toBeVisible();
  });
});
