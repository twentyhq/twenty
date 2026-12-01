// Tests call setIntersecting to move the observed element in or out of view
export class IntersectionObserverStub {
  static instances: IntersectionObserverStub[] = [];

  readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    IntersectionObserverStub.instances.push(this);
  }

  observe() {}

  disconnect() {}

  setIntersecting(isIntersecting: boolean) {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}
