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

    input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        code: 'Escape',
        bubbles: true,
      }),
    );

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

  it('should not forward typing', () => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', code: 'KeyK', bubbles: true }),
    );

    expect(forwardKeyDown).not.toHaveBeenCalled();
  });
});
