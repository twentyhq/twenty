import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, createEvent, fireEvent, render } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { SidePanelForDesktop } from '@/side-panel/components/SidePanelForDesktop';
import { isSidePanelClosingState } from '@/side-panel/states/isSidePanelClosingState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { isSidePanelShrinkingFromFullWidthState } from '@/side-panel/states/isSidePanelShrinkingFromFullWidthState';
import { resizablePanelWidthChangeSourcesState } from '@/ui/layout/resizable-panel/states/resizablePanelWidthChangeSourcesState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const sidePanelCloseAnimationCompleteCleanupMock = jest.fn();

jest.mock('framer-motion', () => ({
  useReducedMotion: () => false,
}));

jest.mock('@/side-panel/components/SidePanelRouter', () => ({
  SidePanelRouter: () => <div data-testid="side-panel-content" />,
}));

jest.mock('@/side-panel/components/SidePanelWidthEffect', () => ({
  SidePanelWidthEffect: () => null,
}));

jest.mock('twenty-ui/primitives/layout', () => ({
  ...jest.requireActual('twenty-ui/primitives/layout'),
  ResizeHandle: () => null,
}));

jest.mock(
  '@/side-panel/hooks/useSidePanelCloseAnimationCompleteCleanup',
  () => ({
    useSidePanelCloseAnimationCompleteCleanup: () => ({
      sidePanelCloseAnimationCompleteCleanup:
        sidePanelCloseAnimationCompleteCleanupMock,
    }),
  }),
);

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({ closeSidePanelMenu: jest.fn() }),
}));

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>
    <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
  </I18nProvider>
);

// jsdom has no TransitionEvent, so propertyName must be set by hand
const fireWidthTransitionEvent = (
  element: Element,
  eventName: 'transitionRun' | 'transitionEnd',
) => {
  const event = createEvent[eventName](element);

  Object.defineProperty(event, 'propertyName', { value: 'width' });
  fireEvent(element, event);
};

const getSidePanelWrapperElement = (container: HTMLElement) => {
  const wrapperElement = container.querySelector('[data-side-panel]');

  if (!isDefined(wrapperElement)) {
    throw new Error('side panel wrapper not found');
  }

  return wrapperElement;
};

const getWidthChangeSources = () =>
  jotaiStore.get(resizablePanelWidthChangeSourcesState.atom);

const startHandoffShrink = () => {
  act(() => {
    jotaiStore.set(isSidePanelShrinkingFromFullWidthState.atom, true);
  });
};

describe('SidePanelForDesktop', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
    sidePanelCloseAnimationCompleteCleanupMock.mockImplementation(() => {
      jotaiStore.set(isSidePanelClosingState.atom, false);
    });
  });

  it('should keep the content mounted while closing after a handoff entrance', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { queryByTestId } = render(<SidePanelForDesktop />, {
      wrapper: Wrapper,
    });

    startHandoffShrink();

    expect(queryByTestId('side-panel-content')).toBeInTheDocument();

    act(() => {
      jotaiStore.set(isSidePanelOpenedState.atom, false);
    });

    expect(queryByTestId('side-panel-content')).toBeInTheDocument();
  });

  it('should shrink from full width when the handoff continues the chat', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { container } = render(<SidePanelForDesktop />, { wrapper: Wrapper });

    const wrapperElement = container.querySelector('[data-side-panel]');

    if (wrapperElement === null) {
      throw new Error('side panel wrapper not found');
    }

    expect(wrapperElement).toHaveAttribute(
      'data-shrink-from-full-width',
      'false',
    );

    startHandoffShrink();

    expect(wrapperElement).toHaveAttribute(
      'data-shrink-from-full-width',
      'true',
    );
  });

  it('should stop shrinking from full width once the entrance animation ends', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { container } = render(<SidePanelForDesktop />, { wrapper: Wrapper });

    const wrapperElement = container.querySelector('[data-side-panel]');

    if (wrapperElement === null) {
      throw new Error('side panel wrapper not found');
    }

    startHandoffShrink();

    expect(wrapperElement).toHaveAttribute(
      'data-shrink-from-full-width',
      'true',
    );

    fireEvent.animationEnd(wrapperElement);

    expect(wrapperElement).toHaveAttribute(
      'data-shrink-from-full-width',
      'false',
    );
  });

  it('should complete the close lifecycle when closed while the entrance animation is still running', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { container, queryByTestId } = render(<SidePanelForDesktop />, {
      wrapper: Wrapper,
    });

    const wrapperElement = container.querySelector('[data-side-panel]');

    if (wrapperElement === null) {
      throw new Error('side panel wrapper not found');
    }

    startHandoffShrink();

    act(() => {
      jotaiStore.set(isSidePanelOpenedState.atom, false);
      jotaiStore.set(isSidePanelClosingState.atom, true);
    });

    fireEvent.animationEnd(wrapperElement);

    expect(sidePanelCloseAnimationCompleteCleanupMock).toHaveBeenCalled();
    expect(queryByTestId('side-panel-content')).not.toBeInTheDocument();
  });

  it('should run the close cleanup once when both the animation and the transition end', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { container } = render(<SidePanelForDesktop />, { wrapper: Wrapper });

    const wrapperElement = container.querySelector('[data-side-panel]');

    if (wrapperElement === null) {
      throw new Error('side panel wrapper not found');
    }

    startHandoffShrink();

    act(() => {
      jotaiStore.set(isSidePanelOpenedState.atom, false);
      jotaiStore.set(isSidePanelClosingState.atom, true);
    });

    fireEvent.animationEnd(wrapperElement);
    fireEvent.transitionEnd(wrapperElement);

    expect(sidePanelCloseAnimationCompleteCleanupMock).toHaveBeenCalledTimes(1);
  });

  it('should not shrink from full width on a normal open', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { container } = render(<SidePanelForDesktop />, { wrapper: Wrapper });

    expect(container.querySelector('[data-side-panel]')).toHaveAttribute(
      'data-shrink-from-full-width',
      'false',
    );
  });

  it('should mark the side panel width as changing while its width transition runs', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { container } = render(<SidePanelForDesktop />, { wrapper: Wrapper });
    const wrapperElement = getSidePanelWrapperElement(container);

    fireWidthTransitionEvent(wrapperElement, 'transitionRun');

    expect(getWidthChangeSources()).toEqual(['side-panel']);

    fireWidthTransitionEvent(wrapperElement, 'transitionEnd');

    expect(getWidthChangeSources()).toEqual([]);
  });

  it('should keep another panel width change active when its own transition ends', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);
    jotaiStore.set(resizablePanelWidthChangeSourcesState.atom, [
      'navigation-drawer',
    ]);

    const { container } = render(<SidePanelForDesktop />, { wrapper: Wrapper });
    const wrapperElement = getSidePanelWrapperElement(container);

    fireWidthTransitionEvent(wrapperElement, 'transitionRun');
    fireWidthTransitionEvent(wrapperElement, 'transitionEnd');

    expect(getWidthChangeSources()).toEqual(['navigation-drawer']);
  });

  it('should ignore width transitions of nested elements', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { getByTestId } = render(<SidePanelForDesktop />, {
      wrapper: Wrapper,
    });

    fireWidthTransitionEvent(
      getByTestId('side-panel-content'),
      'transitionRun',
    );

    expect(getWidthChangeSources()).toEqual([]);
  });

  it('should release the width change when the shrink is canceled without an animation end', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    render(<SidePanelForDesktop />, { wrapper: Wrapper });

    startHandoffShrink();

    expect(getWidthChangeSources()).toEqual(['side-panel-shrink']);

    act(() => {
      jotaiStore.set(isSidePanelShrinkingFromFullWidthState.atom, false);
    });

    expect(getWidthChangeSources()).toEqual([]);
  });

  it('should release its width changes when unmounted mid-transition', () => {
    jotaiStore.set(isSidePanelOpenedState.atom, true);

    const { container, unmount } = render(<SidePanelForDesktop />, {
      wrapper: Wrapper,
    });

    fireWidthTransitionEvent(
      getSidePanelWrapperElement(container),
      'transitionRun',
    );
    unmount();

    expect(getWidthChangeSources()).toEqual([]);
  });
});
