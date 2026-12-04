import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { overrideMediaQueryMatches } from '@ui/testing/utils/overrideMediaQueryMatches';

import { AssistantAvatar } from '../AssistantAvatar';
import { ASSISTANT_AVATAR_SHAPES } from '../internal/constants/assistantAvatarShapes.constant';

let restoreMediaQueryMatches: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  restoreMediaQueryMatches = overrideMediaQueryMatches({
    '(prefers-reduced-motion: no-preference)': true,
  });
});

afterEach(() => {
  cleanup();
  restoreMediaQueryMatches();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('schedules nothing and loads no pose sheet while static', () => {
  const imageConstructor = vi.spyOn(window, 'Image');
  const addWindowListener = vi.spyOn(window, 'addEventListener');

  render(
    <>
      {ASSISTANT_AVATAR_SHAPES.map((shape) => (
        <AssistantAvatar
          key={shape}
          shape={shape}
          size={40}
          aria-label={shape}
        />
      ))}
    </>,
  );
  vi.advanceTimersByTime(10_000);

  expect(vi.getTimerCount()).toBe(0);
  expect(imageConstructor).not.toHaveBeenCalled();
  expect(addWindowListener).not.toHaveBeenCalled();
  for (const avatar of screen.getAllByRole('img')) {
    expect(avatar.style.getPropertyValue('--assistant-avatar-turn-image')).toBe(
      '',
    );
    expect(avatar.querySelector('svg')).toBeNull();
  }
});
