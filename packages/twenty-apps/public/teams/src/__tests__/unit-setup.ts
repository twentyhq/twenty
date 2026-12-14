// jsdom has no PointerEvent, which twenty-ui's base-ui controls construct on click.
if (typeof window !== 'undefined' && !('PointerEvent' in window)) {
  class JsdomPointerEvent extends MouseEvent {
    readonly pointerId: number;
    readonly pointerType: string;

    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
      this.pointerType = init.pointerType ?? '';
    }
  }

  Object.defineProperty(window, 'PointerEvent', { value: JsdomPointerEvent });
}
