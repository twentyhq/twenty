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

  it('should forward the search key pressed outside a field', () => {
    const button = document.createElement('button');
    document.body.append(button);

    const keyDownEvent = new KeyboardEvent('keydown', {
      key: '/',
      code: 'Slash',
      bubbles: true,
      cancelable: true,
    });

    button.dispatchEvent(keyDownEvent);

    expect(keyDownEvent.defaultPrevented).toBe(true);
    expect(forwardKeyDown).toHaveBeenCalledTimes(1);
    expect(forwardKeyDown).toHaveBeenCalledWith(
      expect.objectContaining({ key: '/' }),
    );

    button.remove();
  });

  it.each([
    ['an input', '<input />'],
    ['a textarea', '<textarea></textarea>'],
    ['a select', '<select></select>'],
    ['editable content', '<div contenteditable="true"><p></p></div>'],
  ])('should not forward or cancel %s typing /, @ or ?', (_, html) => {
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.append(container);

    const focusedElement =
      container.querySelector('p') ?? container.firstElementChild;

    for (const keyDown of [
      { key: '/', code: 'Slash' },
      { key: '@', code: 'Digit2', shiftKey: true },
      { key: '?', code: 'Slash', shiftKey: true },
    ]) {
      const keyDownEvent = new KeyboardEvent('keydown', {
        ...keyDown,
        bubbles: true,
        cancelable: true,
      });

      focusedElement?.dispatchEvent(keyDownEvent);

      expect(keyDownEvent.defaultPrevented).toBe(false);
    }

    expect(forwardKeyDown).not.toHaveBeenCalled();

    container.remove();
  });

  it('should forward the search key pressed on a checkbox', () => {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    document.body.append(checkbox);

    checkbox.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: '/',
        code: 'Slash',
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(forwardKeyDown).toHaveBeenCalledTimes(1);

    checkbox.remove();
  });

  it('should still forward Cmd+K pressed in an input', () => {
    const input = document.createElement('input');
    document.body.append(input);

    input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'k',
        code: 'KeyK',
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(forwardKeyDown).toHaveBeenCalledTimes(1);

    input.remove();
  });
});
