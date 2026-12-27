import { restoreScrollTopWhenScrollable } from '@/ui/utilities/scroll/utils/restoreScrollTopWhenScrollable';

describe('restoreScrollTopWhenScrollable', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('restores the saved position once the content overflows', () => {
    const scrollWrapperElement = {
      clientHeight: 100,
      scrollHeight: 100,
      scrollTo: jest.fn(),
    };

    restoreScrollTopWhenScrollable({ scrollWrapperElement, scrollTop: 80 });

    jest.advanceTimersToNextTimer();
    expect(scrollWrapperElement.scrollTo).not.toHaveBeenCalled();

    scrollWrapperElement.scrollHeight = 200;
    jest.advanceTimersToNextTimer();

    expect(scrollWrapperElement.scrollTo).toHaveBeenCalledWith({ top: 80 });
    expect(jest.getTimerCount()).toBe(0);
  });

  it('cancels the pending retry when the wrapper unmounts', () => {
    const scrollWrapperElement = {
      clientHeight: 100,
      scrollHeight: 100,
      scrollTo: jest.fn(),
    };

    const cancelRestoration = restoreScrollTopWhenScrollable({
      scrollWrapperElement,
      scrollTop: 80,
    });

    jest.advanceTimersToNextTimer();
    cancelRestoration();
    scrollWrapperElement.scrollHeight = 200;
    jest.advanceTimersToNextTimer();

    expect(scrollWrapperElement.scrollTo).not.toHaveBeenCalled();
  });
});
