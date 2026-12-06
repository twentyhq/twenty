import { isFrontComponentForwardedKeyDown } from '../isFrontComponentForwardedKeyDown';

const NO_MODIFIERS = {
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
};

describe('isFrontComponentForwardedKeyDown', () => {
  it('should forward Escape', () => {
    expect(
      isFrontComponentForwardedKeyDown({
        key: 'Escape',
        code: 'Escape',
        ...NO_MODIFIERS,
      }),
    ).toBe(true);
  });

  it('should forward Cmd+K and Ctrl+K', () => {
    expect(
      isFrontComponentForwardedKeyDown({
        key: 'k',
        code: 'KeyK',
        ...NO_MODIFIERS,
        metaKey: true,
      }),
    ).toBe(true);
    expect(
      isFrontComponentForwardedKeyDown({
        key: 'k',
        code: 'KeyK',
        ...NO_MODIFIERS,
        ctrlKey: true,
      }),
    ).toBe(true);
  });

  it('should not forward K typed without a modifier', () => {
    expect(
      isFrontComponentForwardedKeyDown({
        key: 'k',
        code: 'KeyK',
        ...NO_MODIFIERS,
      }),
    ).toBe(false);
  });

  it('should not forward other shortcuts', () => {
    expect(
      isFrontComponentForwardedKeyDown({
        key: 'Backspace',
        code: 'Backspace',
        ...NO_MODIFIERS,
        metaKey: true,
      }),
    ).toBe(false);
    expect(
      isFrontComponentForwardedKeyDown({
        key: 'k',
        code: 'KeyK',
        ...NO_MODIFIERS,
        metaKey: true,
        shiftKey: true,
      }),
    ).toBe(false);
  });
});
