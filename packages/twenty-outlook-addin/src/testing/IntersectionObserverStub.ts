// Tests call setIntersecting to move the observed element in or out of view
export class IntersectionObserverStub {
  static instances: IntersectionObserverStub[] = [];

  readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    IntersectionObserverStub.instances.push(this);
  }

  isConnected = false;

  observe() {
    this.isConnected = true;
  }

  disconnect() {
    this.isConnected = false;
  }

  setIntersecting(isIntersecting: boolean) {
    if (!this.isConnected) {
      return;
    }

    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}
