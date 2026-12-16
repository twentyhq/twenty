import { dispatchFrontComponentIframeKeyDown } from '../dispatchFrontComponentIframeKeyDown';

describe('dispatchFrontComponentIframeKeyDown', () => {
  it('should replay the key on the host document from the frame', () => {
    const iframe = document.createElement('iframe');
    document.body.append(iframe);

    const receivedEvents: KeyboardEvent[] = [];
    const recordEvent = (event: KeyboardEvent) => receivedEvents.push(event);

    document.addEventListener('keydown', recordEvent);
    document.addEventListener('keyup', recordEvent);

    dispatchFrontComponentIframeKeyDown({
      iframe,
      keyDown: {
        key: 'k',
        code: 'KeyK',
        altKey: false,
        ctrlKey: false,
        metaKey: true,
        shiftKey: false,
      },
    });

    document.removeEventListener('keydown', recordEvent);
    document.removeEventListener('keyup', recordEvent);
    iframe.remove();

    expect(
      receivedEvents.map(({ type, key, metaKey, target }) => ({
        type,
        key,
        metaKey,
        target,
      })),
    ).toEqual([
      { type: 'keydown', key: 'k', metaKey: true, target: iframe },
      { type: 'keyup', key: 'k', metaKey: true, target: iframe },
    ]);
  });
});
