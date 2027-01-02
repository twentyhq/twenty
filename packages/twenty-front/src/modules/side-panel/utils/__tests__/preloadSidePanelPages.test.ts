import { SidePanelPages } from 'twenty-shared/types';

import { SidePanelSubPages } from '@/side-panel/types/SidePanelSubPages';
import { preloadSidePanelPages } from '@/side-panel/utils/preloadSidePanelPages';
import { lazyWithPreload } from '~/utils/lazyWithPreload';
import { scheduleIdleCallback } from '~/utils/scheduleIdleCallback';

jest.mock('~/utils/scheduleIdleCallback');

const mockLoadedPages: string[] = [];
const mockFailingPages = new Set<string>();

const mockPage = (name: string) =>
  lazyWithPreload(async () => {
    mockLoadedPages.push(name);

    if (mockFailingPages.has(name)) {
      throw new Error('Failed to fetch dynamically imported module');
    }

    return { default: () => null };
  });

jest.mock('@/side-panel/constants/SidePanelPagesConfig', () => ({
  get SIDE_PANEL_PAGES_CONFIG() {
    return mockPagesConfig;
  },
}));

jest.mock('@/side-panel/constants/SidePanelSubPagesConfig', () => ({
  get SIDE_PANEL_SUB_PAGES_CONFIG() {
    return mockSubPagesConfig;
  },
}));

let mockPagesConfig: Map<SidePanelPages, ReturnType<typeof mockPage>>;
let mockSubPagesConfig: Map<SidePanelSubPages, ReturnType<typeof mockPage>>;

const cancelIdleCallback = jest.fn();
let idleCallbacks: (() => void)[] = [];

const runNextIdleCallback = async () => {
  idleCallbacks.shift()?.();
  await new Promise((resolve) => setTimeout(resolve, 0));
};

describe('preloadSidePanelPages', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoadedPages.length = 0;
    mockFailingPages.clear();
    idleCallbacks = [];

    jest.mocked(scheduleIdleCallback).mockImplementation((callback) => {
      idleCallbacks.push(callback);

      return cancelIdleCallback;
    });

    mockPagesConfig = new Map([
      [SidePanelPages.MergeRecords, mockPage('merge')],
      [SidePanelPages.AskAI, mockPage('ask-ai')],
      [SidePanelPages.SearchRecords, mockPage('search')],
      [SidePanelPages.CommandMenuDisplay, mockPage('command-menu')],
    ]);
    mockSubPagesConfig = new Map([
      [SidePanelSubPages.PageLayoutGraphFilter, mockPage('chart-filter')],
    ]);
  });

  it('should load one page per idle callback, the most used ones first', async () => {
    preloadSidePanelPages();

    expect(mockLoadedPages).toEqual([]);

    await runNextIdleCallback();

    expect(mockLoadedPages).toEqual(['command-menu']);

    while (idleCallbacks.length > 0) {
      await runNextIdleCallback();
    }

    expect(mockLoadedPages).toEqual([
      'command-menu',
      'search',
      'ask-ai',
      'merge',
      'chart-filter',
    ]);
  });

  it('should stop once a page fails to load', async () => {
    mockFailingPages.add('search');

    preloadSidePanelPages();
    await runNextIdleCallback();
    await runNextIdleCallback();

    expect(mockLoadedPages).toEqual(['command-menu', 'search']);
    expect(idleCallbacks).toHaveLength(0);
  });

  it('should stop once cancelled', async () => {
    const cancelPreload = preloadSidePanelPages();

    idleCallbacks.shift()?.();
    cancelPreload();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(cancelIdleCallback).toHaveBeenCalled();
    expect(mockLoadedPages).toEqual(['command-menu']);
    expect(idleCallbacks).toHaveLength(0);
  });
});
