import { fireEvent, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { Key } from 'ts-key-enum';

import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { DEFAULT_GLOBAL_HOTKEYS_CONFIG } from '@/ui/utilities/hotkey/constants/DefaultGlobalHotkeysConfig';
import { IsHotkeyBoundaryActiveContext } from '@/ui/utilities/hotkey/contexts/IsHotkeyBoundaryActiveContext';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

const FOCUS_ID = 'record-show-page';

describe('useHotkeysOnFocusedElement', () => {
  it('leaves the key to the active boundary when an inactive one registered first', () => {
    const store = createStore();

    store.set(focusStackState.atom, [
      {
        focusId: FOCUS_ID,
        componentInstance: {
          componentType: FocusComponentType.PAGE,
          componentInstanceId: FOCUS_ID,
        },
        globalHotkeysConfig: DEFAULT_GLOBAL_HOTKEYS_CONFIG,
      },
    ]);

    const renderHotkeyInBoundary = ({
      isBoundaryActive,
    }: {
      isBoundaryActive: boolean;
    }) => {
      const callback = jest.fn();

      renderHook(
        () =>
          useHotkeysOnFocusedElement({
            keys: [Key.Enter],
            callback,
            focusId: FOCUS_ID,
          }),
        {
          wrapper: ({ children }: { children: ReactNode }) => (
            <Provider store={store}>
              <IsHotkeyBoundaryActiveContext.Provider
                value={() => isBoundaryActive}
              >
                {children}
              </IsHotkeyBoundaryActiveContext.Provider>
            </Provider>
          ),
        },
      );

      return callback;
    };

    const inactiveBoundaryCallback = renderHotkeyInBoundary({
      isBoundaryActive: false,
    });
    const activeBoundaryCallback = renderHotkeyInBoundary({
      isBoundaryActive: true,
    });

    fireEvent.keyDown(document, { key: Key.Enter, code: 'Enter' });

    expect(inactiveBoundaryCallback).not.toHaveBeenCalled();
    expect(activeBoundaryCallback).toHaveBeenCalledTimes(1);
  });
});
