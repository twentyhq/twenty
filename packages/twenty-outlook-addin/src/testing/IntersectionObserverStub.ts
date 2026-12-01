export class IntersectionObserverStub implements IntersectionObserver {
  static instances: IntersectionObserverStub[] = [];

  readonly root = null;
  readonly rootMargin = '0px';
  readonly thresholds = [0];
  readonly callback: IntersectionObserverCallback;
  isConnected = false;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    IntersectionObserverStub.instances.push(this);
  }

  observe() {
    this.isConnected = true;
  }

  unobserve() {}

  disconnect() {
    this.isConnected = false;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  setIntersecting(isIntersecting: boolean) {
    if (!this.isConnected) {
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
          target: document.body,
          time: 0,
        },
      ],
      this,
    );
  }
}
