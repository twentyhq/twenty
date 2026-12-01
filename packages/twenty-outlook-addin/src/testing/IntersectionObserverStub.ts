import { isDefined } from 'twenty-shared/utils';

export class IntersectionObserverStub implements IntersectionObserver {
  static instances: IntersectionObserverStub[] = [];

  readonly root = null;
  readonly rootMargin = '0px';
  readonly thresholds = [0];
  readonly callback: IntersectionObserverCallback;
  isConnected = false;
  observedTarget: Element | null = null;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    IntersectionObserverStub.instances.push(this);
  }

  observe(target: Element) {
    this.isConnected = true;
    this.observedTarget = target;
  }

  unobserve() {}

  disconnect() {
    this.isConnected = false;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  setIntersecting(isIntersecting: boolean) {
    if (!this.isConnected || !isDefined(this.observedTarget)) {
      return;
    }

    const emptyRect = new DOMRectReadOnly();

    this.callback(
      [
        {
          isIntersecting,
          intersectionRatio: isIntersecting ? 1 : 0,
          boundingClientRect: emptyRect,
          intersectionRect: emptyRect,
          rootBounds: null,
          target: this.observedTarget,
          time: 0,
        },
      ],
      this,
    );
  }
}
