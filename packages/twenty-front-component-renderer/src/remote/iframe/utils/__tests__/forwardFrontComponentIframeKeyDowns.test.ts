import { forwardFrontComponentIframeKeyDowns } from '../forwardFrontComponentIframeKeyDowns';

describe('forwardFrontComponentIframeKeyDowns', () => {
  const forwardKeyDown = jest.fn();

  beforeAll(() => {
    forwardFrontComponentIframeKeyDowns({
      targetWindow: window,
      forwardKeyDown,
    });
  });

  beforeEach(() => {
    forwardKeyDown.mockClear();
  });

  it('should forward Escape pressed in an input', () => {
    const input = document.createElement('input');
    document.body.append(input);

    const keyDownEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      code: 'Escape',
      bubbles: true,
      cancelable: true,
    });

    input.dispatchEvent(keyDownEvent);

    expect(keyDownEvent.defaultPrevented).toBe(true);
    expect(forwardKeyDown).toHaveBeenCalledTimes(1);
    expect(forwardKeyDown).toHaveBeenCalledWith({
      key: 'Escape',
      code: 'Escape',
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
    });

    input.remove();
  });

  it('should not forward a key the component handled', () => {
    const handleKeyDown = (event: KeyboardEvent) => event.preventDefault();

    document.addEventListener('keydown', handleKeyDown);

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );

    document.removeEventListener('keydown', handleKeyDown);

    expect(forwardKeyDown).not.toHaveBeenCalled();
  });

  it('should not forward or cancel typing', () => {
    const keyDownEvent = new KeyboardEvent('keydown', {
      key: 'k',
      code: 'KeyK',
      bubbles: true,
      cancelable: true,
    });

    document.body.dispatchEvent(keyDownEvent);

    expect(keyDownEvent.defaultPrevented).toBe(false);
    expect(forwardKeyDown).not.toHaveBeenCalled();
  });
});
