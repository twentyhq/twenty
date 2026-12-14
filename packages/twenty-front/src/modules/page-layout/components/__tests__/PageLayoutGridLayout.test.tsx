import { PageLayoutGridLayout } from '@/page-layout/components/PageLayoutGridLayout';
import { PageLayoutEditModeProviderContext } from '@/page-layout/contexts/PageLayoutEditModeContext';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { makeWidget } from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { LayoutRenderingProvider } from '@/ui/layout/contexts/LayoutRenderingContext';
import { TabListComponentInstanceContext } from '@/ui/layout/tab-list/states/contexts/TabListComponentInstanceContext';
import { ScrollWrapper } from '@/ui/utilities/scroll/components/ScrollWrapper';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { type ReactNode } from 'react';
import {
  mockAllIsIntersecting,
  mockIsIntersecting,
} from 'react-intersection-observer/test-utils';
import { PageLayoutType, WidgetType } from '~/generated-metadata/graphql';

jest.mock('react-grid-layout', () => ({
  Responsive: ({ children }: { children: ReactNode }) => children,
  useContainerWidth: () => ({ mounted: true, width: 1000 }),
}));

jest.mock('@/page-layout/components/ReactGridLayoutCardWrapper', () => ({
  ReactGridLayoutCardWrapper: ({ children }: { children: ReactNode }) => (
    <article>{children}</article>
  ),
}));

jest.mock('@/page-layout/components/PageLayoutGridLayoutDragSelector', () => ({
  PageLayoutGridLayoutDragSelector: () => null,
}));

jest.mock('@/page-layout/components/PageLayoutGridOverlay', () => ({
  PageLayoutGridOverlay: () => null,
}));

jest.mock('@/page-layout/widgets/components/WidgetPlaceholder', () => ({
  WidgetPlaceholder: () => null,
}));

jest.mock('@/page-layout/widgets/components/WidgetRenderer', () => ({
  WidgetRenderer: ({ widget }: { widget: PageLayoutWidget }) => (
    <div>{widget.title}</div>
  ),
}));

jest.mock(
  '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow',
  () => ({
    usePageLayoutTabWithVisibleWidgetsOrThrow: () => ({
      widgets: [
        { ...makeWidget('Chart', 0), type: WidgetType.GRAPH },
        { ...makeWidget('Table', 1), type: WidgetType.RECORD_TABLE },
        { ...makeWidget('Note', 2), type: WidgetType.STANDALONE_RICH_TEXT },
      ],
    }),
  }),
);

const getGrid = ({
  layoutType = PageLayoutType.DASHBOARD,
  isInEditMode = false,
}: { layoutType?: PageLayoutType; isInEditMode?: boolean } = {}) => (
  <LayoutRenderingProvider
    value={{ layoutType, targetRecordIdentifier: undefined }}
  >
    <PageLayoutEditModeProviderContext value={{ isInEditMode }}>
      <PageLayoutComponentInstanceContext.Provider
        value={{ instanceId: 'layout' }}
      >
        <TabListComponentInstanceContext.Provider
          value={{ instanceId: 'tabs' }}
        >
          {layoutType === PageLayoutType.DASHBOARD ? (
            <ScrollWrapper componentInstanceId="grid">
              <PageLayoutGridLayout tabId="tab-1" />
            </ScrollWrapper>
          ) : (
            <PageLayoutGridLayout tabId="tab-1" />
          )}
        </TabListComponentInstanceContext.Provider>
      </PageLayoutComponentInstanceContext.Provider>
    </PageLayoutEditModeProviderContext>
  </LayoutRenderingProvider>
);

describe('PageLayoutGridLayout', () => {
  it('defers dashboard data widgets until near the viewport and keeps them mounted', () => {
    render(getGrid());
    mockAllIsIntersecting(false);

    expect(screen.getByText('Note')).toBeInTheDocument();
    expect(screen.queryByText('Chart')).not.toBeInTheDocument();
    expect(screen.queryByText('Table')).not.toBeInTheDocument();

    const [chartSlot, tableSlot] = screen.getAllByRole('article');
    mockIsIntersecting(within(chartSlot).getByRole('generic'), true);
    const chart = screen.getByText('Chart');
    expect(screen.queryByText('Table')).not.toBeInTheDocument();

    mockIsIntersecting(within(tableSlot).getByRole('generic'), true);
    const table = screen.getByText('Table');

    mockAllIsIntersecting(false);
    expect(screen.getByText('Table')).toBe(table);
    expect(screen.getByText('Chart')).toBe(chart);
  });

  it('loads the entire dashboard when editing and keeps widget state on exit', () => {
    const { rerender } = render(getGrid());
    rerender(getGrid({ isInEditMode: true }));
    const table = screen.getByText('Table');

    rerender(getGrid());
    expect(screen.getByText('Table')).toBe(table);
  });

  it('mounts offscreen widgets before printing', () => {
    render(getGrid());
    fireEvent(window, new Event('beforeprint'));
    expect(screen.getByText('Table')).toBeInTheDocument();
    expect(screen.getByText('Chart')).toBeInTheDocument();
  });

  it.each([PageLayoutType.STANDALONE_PAGE, PageLayoutType.RECORD_PAGE])(
    'keeps %s grids eager',
    (layoutType) => {
      render(getGrid({ layoutType }));
      expect(screen.getByText('Table')).toBeInTheDocument();
      expect(screen.getByText('Chart')).toBeInTheDocument();
    },
  );
});
