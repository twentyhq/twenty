import { useEffect, useRef } from 'react';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

export const useAssistantAvatarPointerTracking = (enabled: boolean) => {
  const avatarRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const avatar = avatarRef.current;
    const view = avatar?.ownerDocument.defaultView;

    if (!enabled || !avatar || !view) {
      return;
    }

    const motion = view.matchMedia(
      doNotTranslate('(prefers-reduced-motion: no-preference)'),
    );
    let pointer: { x: number; y: number } | undefined;
    let frame: number | undefined;
    let previousTime: number | undefined;
    let measureTarget = false;
    let targetTurn = 0;
    let targetPitch = 0;
    let turn = 0;
    let pitch = 0;
    let gazeTurn = 0;
    let gazePitch = 0;

    const updatePose = (time: number) => {
      frame = undefined;
      if (!pointer) {
        return;
      }
      if (measureTarget) {
        const bounds = avatar.getBoundingClientRect();
        const dx = pointer.x - (bounds.left + bounds.width / 2);
        const dy = pointer.y - (bounds.top + bounds.height / 2);
        const distance = Math.hypot(dx, dy, bounds.width * 3) || 1;
        targetTurn = (5 * dx) / distance;
        targetPitch = (-18 * dy) / distance;
        measureTarget = false;
      }

      const elapsed = previousTime === undefined ? 16 : time - previousTime;
      previousTime = time;
      const headStep = -Math.expm1(-elapsed / 65);
      const gazeStep = -Math.expm1(-elapsed / 32);
      turn += (targetTurn - turn) * headStep;
      pitch += (targetPitch - pitch) * headStep;
      gazeTurn += (targetTurn - gazeTurn) * gazeStep;
      gazePitch += (targetPitch - gazePitch) * gazeStep;

      const settled =
        Math.abs(turn - targetTurn) < 0.003 &&
        Math.abs(pitch - targetPitch) < 0.01;
      if (settled) {
        turn = gazeTurn = targetTurn;
        pitch = gazePitch = targetPitch;
        previousTime = undefined;
      } else {
        frame = view.requestAnimationFrame(updatePose);
      }

      avatar.style.setProperty('--assistant-avatar-pointer-turn', String(turn));
      avatar.style.setProperty(
        '--assistant-avatar-pointer-pitch',
        `${pitch}deg`,
      );
      avatar.style.setProperty(
        '--assistant-avatar-gaze-turn',
        String(gazeTurn - turn),
      );
      avatar.style.setProperty(
        '--assistant-avatar-gaze-pitch',
        `${gazePitch - pitch}deg`,
      );
      avatar.dataset.followingPointer = '';
    };

    const schedulePose = () => {
      measureTarget = true;
      if (pointer && frame === undefined) {
        frame = view.requestAnimationFrame(updatePose);
      }
    };

    const resetPose = () => {
      pointer = undefined;
      previousTime = undefined;
      targetTurn = targetPitch = 0;
      turn = pitch = 0;
      gazeTurn = gazePitch = 0;
      if (frame !== undefined) {
        view.cancelAnimationFrame(frame);
        frame = undefined;
      }
      delete avatar.dataset.followingPointer;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !motion.matches) {
        resetPose();
        return;
      }
      pointer = { x: event.clientX, y: event.clientY };
      schedulePose();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) {
        resetPose();
      }
    };

    view.addEventListener('pointermove', onPointerMove, { passive: true });
    view.addEventListener('pointerout', onPointerOut);
    view.addEventListener('blur', resetPose);
    view.addEventListener('resize', schedulePose);
    view.addEventListener('scroll', schedulePose, true);
    motion.addEventListener('change', resetPose);
    return () => {
      view.removeEventListener('pointermove', onPointerMove);
      view.removeEventListener('pointerout', onPointerOut);
      view.removeEventListener('blur', resetPose);
      view.removeEventListener('resize', schedulePose);
      view.removeEventListener('scroll', schedulePose, true);
      motion.removeEventListener('change', resetPose);
      resetPose();
      avatar.style.removeProperty('--assistant-avatar-pointer-turn');
      avatar.style.removeProperty('--assistant-avatar-pointer-pitch');
      avatar.style.removeProperty('--assistant-avatar-gaze-turn');
      avatar.style.removeProperty('--assistant-avatar-gaze-pitch');
    };
  }, [enabled]);

  return avatarRef;
};
