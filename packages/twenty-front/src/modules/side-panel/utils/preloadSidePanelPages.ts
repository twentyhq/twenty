import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { SIDE_PANEL_PAGES_CONFIG } from '@/side-panel/constants/SidePanelPagesConfig';
import { SIDE_PANEL_SUB_PAGES_CONFIG } from '@/side-panel/constants/SidePanelSubPagesConfig';
import { scheduleIdleCallback } from '~/utils/scheduleIdleCallback';

const FIRST_PAGES_TO_PRELOAD = [
  SidePanelPages.CommandMenuDisplay,
  SidePanelPages.SearchRecords,
  SidePanelPages.AskAI,
] as const;

const PAGE_PRELOAD_IDLE_TIMEOUT_MS = 500;

export const preloadSidePanelPages = (): (() => void) => {
  const pagesToPreload = new Set([
    ...FIRST_PAGES_TO_PRELOAD.map((page) => SIDE_PANEL_PAGES_CONFIG.get(page)),
    ...SIDE_PANEL_PAGES_CONFIG.values(),
    ...SIDE_PANEL_SUB_PAGES_CONFIG.values(),
  ]).values();

  let isCancelled = false;
  let cancelIdleCallback: () => void;

  const scheduleNextPagePreload = () => {
    cancelIdleCallback = scheduleIdleCallback(
      async () => {
        const page = pagesToPreload.next().value;

        if (!isDefined(page)) {
          return;
        }

        const isPageLoaded = await page.preload();

        // Going on while offline would fail every page left
        if (isPageLoaded && !isCancelled) {
          scheduleNextPagePreload();
        }
      },
      { timeout: PAGE_PRELOAD_IDLE_TIMEOUT_MS },
    );
  };

  scheduleNextPagePreload();

  return () => {
    isCancelled = true;
    cancelIdleCallback();
  };
};
