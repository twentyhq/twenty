import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { overrideMediaQueryMatches } from '@ui/testing/utils/overrideMediaQueryMatches';

import { AssistantAvatar } from '../AssistantAvatar';

const IDLE_TURN_PROPERTY = '--assistant-avatar-idle-turn';

let restoreMediaQueryMatches: () => void;

const setDocumentHidden = (isHidden: boolean) => {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: isHidden,
  });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

const getAvatar = () => screen.getByRole('img', { name: 'Assistant' });

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  restoreMediaQueryMatches = overrideMediaQueryMatches({
    '(prefers-reduced-motion: no-preference)': true,
  });
});

afterEach(() => {
  cleanup();
  restoreMediaQueryMatches();
  vi.restoreAllMocks();
  vi.useRealTimers();
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: false,
  });
});

it('glances, shows a reaction, then rests while idle', () => {
  render(<AssistantAvatar activity="idle" aria-label="Assistant" />);

  expect(getAvatar().style.getPropertyValue(IDLE_TURN_PROPERTY)).toBe('3.25');
  expect(getAvatar()).not.toHaveAttribute('data-idle-expression');

  act(() => {
    vi.advanceTimersByTime(700);
  });

  expect(getAvatar()).toHaveAttribute('data-idle-expression', 'playful');
  expect(getAvatar().style.getPropertyValue(IDLE_TURN_PROPERTY)).toBe('0');

  act(() => {
    vi.advanceTimersByTime(825);
  });

  expect(getAvatar()).not.toHaveAttribute('data-idle-expression');
});

it('rests while the tab is hidden and resumes when it is shown again', () => {
  render(<AssistantAvatar activity="idle" aria-label="Assistant" />);

  setDocumentHidden(true);

  expect(getAvatar().style.getPropertyValue(IDLE_TURN_PROPERTY)).toBe('0');

  act(() => {
    vi.advanceTimersByTime(5000);
  });

  expect(getAvatar().style.getPropertyValue(IDLE_TURN_PROPERTY)).toBe('0');
  expect(getAvatar()).not.toHaveAttribute('data-idle-expression');

  setDocumentHidden(false);

  expect(getAvatar().style.getPropertyValue(IDLE_TURN_PROPERTY)).toBe('3.25');
});

it('returns to rest when it stops idling', () => {
  const { rerender } = render(
    <AssistantAvatar activity="idle" aria-label="Assistant" />,
  );

  rerender(<AssistantAvatar activity="static" aria-label="Assistant" />);

  expect(getAvatar().style.getPropertyValue(IDLE_TURN_PROPERTY)).toBe('0');

  act(() => {
    vi.advanceTimersByTime(5000);
  });

  expect(getAvatar()).not.toHaveAttribute('data-idle-expression');
});
