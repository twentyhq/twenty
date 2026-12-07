import { afterEach, expect, it, vi } from 'vitest';

import { pickAssistantAvatarIdleGesture } from '../pickAssistantAvatarIdleGesture';

afterEach(() => {
  vi.restoreAllMocks();
});

it('glances, then shows a reaction other than the current face', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5);

  expect(pickAssistantAvatarIdleGesture('default')).toEqual([
    { pose: { turn: 3.25, pitch: 0 }, duration: 700 },
    { pose: { expression: 'playful' }, duration: 825 },
  ]);
  expect(pickAssistantAvatarIdleGesture('playful')).toEqual([
    { pose: { turn: 3.25, pitch: 0 }, duration: 700 },
    { pose: { expression: 'curious' }, duration: 825 },
  ]);
});

it('adds a blink to some gestures and turns the head either way', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.1);

  expect(pickAssistantAvatarIdleGesture('default')).toEqual([
    { pose: { turn: -2.65, pitch: -9 }, duration: 580 },
    { pose: { expression: 'happy' }, duration: 685 },
    { pose: { expression: 'happy', isBlinking: true }, duration: 85 },
  ]);
});
