import { afterEach, beforeEach, vi } from 'vitest';

// jsdom has no layout or canvas: give observed elements a size and a null 2D context.
export const stubMeasuredLayout = ({
  width,
  height,
}: {
  width: number;
  height: number;
}) => {
  class SizedResizeObserver {
    constructor(private readonly callback: ResizeObserverCallback) {}

    observe(target: Element) {
      const entry = { target, contentRect: { width, height } };

      this.callback(
        [entry as ResizeObserverEntry],
        this as unknown as ResizeObserver,
      );
    }

    unobserve() {}

    disconnect() {}
  }

  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', SizedResizeObserver);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
};
