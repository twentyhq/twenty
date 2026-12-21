import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { userEvent, waitFor, within } from 'storybook/test';
import { CustomError } from 'twenty-shared/utils';
import { type createSettingsAiIntegrationStoryFixture } from '~/pages/settings/ai/components/__stories__/createSettingsAiIntegrationStoryFixture';

export const createSettingsAiProbePlay =
  ({
    fixture,
    name,
    shouldWaitForUser,
  }: {
    fixture: ReturnType<typeof createSettingsAiIntegrationStoryFixture>;
    name: string;
    shouldWaitForUser: boolean;
  }) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const playStart = performance.now();
    const marks: Record<string, number | boolean | string> = {};
    const mark = (label: string) => {
      marks[label] ??= Math.round(performance.now() - playStart);
    };
    const longTasks: { start: number; duration: number }[] = [];
    const longTaskObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        longTasks.push({ start: entry.startTime, duration: entry.duration });
      }
    });
    longTaskObserver.observe({ entryTypes: ['longtask'] });

    const store = jotaiStore;
    if (store.get(isCurrentUserLoadedState.atom)) {
      marks.userLoaded = 'beforePlay';
    }
    const unsubscribe = store.sub(isCurrentUserLoadedState.atom, () =>
      mark('userLoaded'),
    );
    fixture.saveAssistantProfile.mockImplementation(() => mark('saveReceived'));

    const mutationObserver = new MutationObserver(() => {
      if (canvasElement.querySelector('[role="alert"]') !== null) {
        mark('alertInserted');
      }
      if (
        canvasElement.querySelector(
          '[role="radiogroup"][aria-label="Assistant avatar"][aria-busy="true"]',
        ) !== null
      ) {
        mark('busy');
      }
    });
    mutationObserver.observe(canvasElement, {
      subtree: true,
      childList: true,
      attributes: true,
    });

    const hugo = await canvas.findByRole('radio', { name: 'Hugo' });
    mark('radioFound');

    if (shouldWaitForUser) {
      await waitFor(
        () => {
          if (!store.get(isCurrentUserLoadedState.atom)) {
            throw new CustomError('User not loaded');
          }
        },
        { timeout: 15000 },
      );
    }

    fixture.failNextAssistantSave();
    mark('clickStart');
    await userEvent.click(hugo);
    mark('clickEnd');

    const waitStart = performance.now();
    try {
      await canvas.findByRole('alert', undefined, { timeout: 15000 });
      marks.alertWait = Math.round(performance.now() - waitStart);
    } catch {
      marks.alertWait = 'never';
    }
    const waitEnd = performance.now();

    marks.blockedDuringWait = Math.round(
      longTasks
        .filter(({ start }) => start >= waitStart - 50 && start <= waitEnd)
        .reduce((total, { duration }) => total + duration, 0),
    );
    marks.isSameRadio = hugo.isConnected;
    longTaskObserver.disconnect();
    mutationObserver.disconnect();
    unsubscribe();

    // oxlint-disable-next-line no-console
    console.warn(`PROBE ${name} ${JSON.stringify(marks)}`);
    throw new CustomError(`PROBE ${name} done`);
  };
