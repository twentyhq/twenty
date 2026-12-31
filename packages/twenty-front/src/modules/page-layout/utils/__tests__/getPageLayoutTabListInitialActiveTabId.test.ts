import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { getPageLayoutTabListInitialActiveTabId } from '@/page-layout/utils/getPageLayoutTabListInitialActiveTabId';

describe('getPageLayoutTabListInitialActiveTabId', () => {
  const createMockTab = (id: string): PageLayoutTab => ({
    isSystemSideEffect: false,
    universalIdentifier: 'universal-identifier-mock',
    id,
    applicationId: '',
    isActive: true,
    pageLayoutId: 'page-layout-1',
    title: `Tab ${id}`,
    position: 0,
    widgets: [],
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  });

  const mockTabs: PageLayoutTab[] = [
    createMockTab('tab-1'),
    createMockTab('tab-2'),
    createMockTab('tab-3'),
  ];

  describe('when activeTabId exists in tabs', () => {
    it('should return activeTabId regardless of context', () => {
      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: 'tab-2',
        tabs: mockTabs,
        defaultTabToFocusOnMobileAndSidePanelId: 'tab-3',
        isMobile: true,
        isInSidePanel: true,
        isInNarrowPane: false,
      });

      expect(result).toBe('tab-2');
    });

    it('should return activeTabId even when not on mobile or in drawer', () => {
      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: 'tab-1',
        tabs: mockTabs,
        defaultTabToFocusOnMobileAndSidePanelId: 'tab-3',
        isMobile: false,
        isInSidePanel: false,
        isInNarrowPane: false,
      });

      expect(result).toBe('tab-1');
    });
  });

  describe('when activeTabId does not exist in tabs', () => {
    describe('on mobile or in side panel', () => {
      it('should return defaultTabToFocusOnMobileAndSidePanelId when on mobile and default exists', () => {
        const result = getPageLayoutTabListInitialActiveTabId({
          activeTabId: 'non-existent-tab',
          tabs: mockTabs,
          defaultTabToFocusOnMobileAndSidePanelId: 'tab-3',
          isMobile: true,
          isInSidePanel: false,
          isInNarrowPane: false,
        });

        expect(result).toBe('tab-3');
      });

      it('should return defaultTabToFocusOnMobileAndSidePanelId when in side panel and default exists', () => {
        const result = getPageLayoutTabListInitialActiveTabId({
          activeTabId: null,
          tabs: mockTabs,
          defaultTabToFocusOnMobileAndSidePanelId: 'tab-2',
          isMobile: false,
          isInSidePanel: true,
          isInNarrowPane: false,
        });

        expect(result).toBe('tab-2');
      });

      it('should return defaultTabToFocusOnMobileAndSidePanelId when in a narrow pane and default exists', () => {
        const result = getPageLayoutTabListInitialActiveTabId({
          activeTabId: null,
          tabs: mockTabs,
          defaultTabToFocusOnMobileAndSidePanelId: 'tab-2',
          isMobile: false,
          isInSidePanel: false,
          isInNarrowPane: true,
        });

        expect(result).toBe('tab-2');
      });

      it('should return defaultTabToFocusOnMobileAndSidePanelId when on mobile and in side panel', () => {
        const result = getPageLayoutTabListInitialActiveTabId({
          activeTabId: null,
          tabs: mockTabs,
          defaultTabToFocusOnMobileAndSidePanelId: 'tab-1',
          isMobile: true,
          isInSidePanel: true,
          isInNarrowPane: false,
        });

        expect(result).toBe('tab-1');
      });

      it('should fallback to first tab when defaultTabToFocusOnMobileAndSidePanelId does not exist', () => {
        const result = getPageLayoutTabListInitialActiveTabId({
          activeTabId: null,
          tabs: mockTabs,
          defaultTabToFocusOnMobileAndSidePanelId: 'non-existent-tab',
          isMobile: true,
          isInSidePanel: false,
          isInNarrowPane: false,
        });

        expect(result).toBe('tab-1');
      });

      it('should fallback to first tab when defaultTabToFocusOnMobileAndSidePanelId is undefined', () => {
        const result = getPageLayoutTabListInitialActiveTabId({
          activeTabId: null,
          tabs: mockTabs,
          defaultTabToFocusOnMobileAndSidePanelId: undefined,
          isMobile: true,
          isInSidePanel: false,
          isInNarrowPane: false,
        });

        expect(result).toBe('tab-1');
      });
    });

    describe('not on mobile and not in side panel', () => {
      it('should return first tab when default is provided', () => {
        const result = getPageLayoutTabListInitialActiveTabId({
          activeTabId: null,
          tabs: mockTabs,
          defaultTabToFocusOnMobileAndSidePanelId: 'tab-3',
          isMobile: false,
          isInSidePanel: false,
          isInNarrowPane: false,
        });

        expect(result).toBe('tab-1');
      });

      it('should return first tab when default is not provided', () => {
        const result = getPageLayoutTabListInitialActiveTabId({
          activeTabId: null,
          tabs: mockTabs,
          defaultTabToFocusOnMobileAndSidePanelId: undefined,
          isMobile: false,
          isInSidePanel: false,
          isInNarrowPane: false,
        });

        expect(result).toBe('tab-1');
      });
    });
  });

  describe('edge cases', () => {
    it('should return null when tabs array is empty', () => {
      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: null,
        tabs: [],
        defaultTabToFocusOnMobileAndSidePanelId: 'tab-1',
        isMobile: false,
        isInSidePanel: false,
        isInNarrowPane: false,
      });

      expect(result).toBe(null);
    });

    it('should return null when tabs array is empty even with default on mobile', () => {
      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: null,
        tabs: [],
        defaultTabToFocusOnMobileAndSidePanelId: 'tab-1',
        isMobile: true,
        isInSidePanel: false,
        isInNarrowPane: false,
      });

      expect(result).toBe(null);
    });

    it('should handle activeTabId being null', () => {
      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: null,
        tabs: mockTabs,
        defaultTabToFocusOnMobileAndSidePanelId: undefined,
        isMobile: false,
        isInSidePanel: false,
        isInNarrowPane: false,
      });

      expect(result).toBe('tab-1');
    });

    it('should handle single tab array', () => {
      const singleTab = [createMockTab('only-tab')];

      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: null,
        tabs: singleTab,
        defaultTabToFocusOnMobileAndSidePanelId: undefined,
        isMobile: false,
        isInSidePanel: false,
        isInNarrowPane: false,
      });

      expect(result).toBe('only-tab');
    });
  });

  describe('priority order', () => {
    it('should prioritize activeTabId over default and context', () => {
      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: 'tab-1',
        tabs: mockTabs,
        defaultTabToFocusOnMobileAndSidePanelId: 'tab-2',
        isMobile: true,
        isInSidePanel: true,
        isInNarrowPane: false,
      });

      expect(result).toBe('tab-1');
    });

    it('should prioritize valid default over first tab when on mobile', () => {
      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: 'non-existent',
        tabs: mockTabs,
        defaultTabToFocusOnMobileAndSidePanelId: 'tab-3',
        isMobile: true,
        isInSidePanel: false,
        isInNarrowPane: false,
      });

      expect(result).toBe('tab-3');
    });

    it('should fallback to first tab when default is invalid on mobile', () => {
      const result = getPageLayoutTabListInitialActiveTabId({
        activeTabId: 'non-existent',
        tabs: mockTabs,
        defaultTabToFocusOnMobileAndSidePanelId: 'invalid-tab',
        isMobile: true,
        isInSidePanel: false,
        isInNarrowPane: false,
      });

      expect(result).toBe('tab-1');
    });
  });
});
