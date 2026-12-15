import { useEffect } from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';

const FOLLOWING_POINTER_ATTRIBUTE = 'data-following-pointer';

type AssistantAvatarPointerTrackingEffectProps = {
  avatar: HTMLSpanElement;
};

export const AssistantAvatarPointerTrackingEffect = ({
  avatar,
}: AssistantAvatarPointerTrackingEffectProps) => {
  useEffect(() => {
    const view = avatar.ownerDocument.defaultView;
    if (!isDefined(view)) {
      return;
    }

    let pointer: { x: number; y: number } | undefined;
    let frame: number | undefined;
    let previousTime: number | undefined;
    let shouldMeasureTarget = false;
    let targetTurn = 0;
    let targetPitch = 0;
    let turn = 0;
    let pitch = 0;
    let gazeTurn = 0;
    let gazePitch = 0;

    const updatePose = (time: number) => {
      frame = undefined;
      if (!isDefined(pointer)) {
        return;
      }
      if (shouldMeasureTarget) {
        const bounds = avatar.getBoundingClientRect();
        const deltaX = pointer.x - (bounds.left + bounds.width / 2);
        const deltaY = pointer.y - (bounds.top + bounds.height / 2);
        const distance = Math.hypot(deltaX, deltaY, bounds.width * 3) || 1;
        targetTurn = (5 * deltaX) / distance;
        targetPitch = (-18 * deltaY) / distance;
        shouldMeasureTarget = false;
      }

      const elapsed = isDefined(previousTime) ? time - previousTime : 16;
      previousTime = time;
      const headStep = -Math.expm1(-elapsed / 65);
      const gazeStep = -Math.expm1(-elapsed / 32);
      turn += (targetTurn - turn) * headStep;
      pitch += (targetPitch - pitch) * headStep;
      gazeTurn += (targetTurn - gazeTurn) * gazeStep;
      gazePitch += (targetPitch - gazePitch) * gazeStep;

      const isSettled =
        Math.abs(turn - targetTurn) < 0.003 &&
        Math.abs(pitch - targetPitch) < 0.01;
      if (isSettled) {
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
      avatar.setAttribute(FOLLOWING_POINTER_ATTRIBUTE, '');
    };

    const schedulePose = () => {
      shouldMeasureTarget = true;
      if (isDefined(pointer) && !isDefined(frame)) {
        frame = view.requestAnimationFrame(updatePose);
      }
    };

    const resetPose = () => {
      pointer = undefined;
      previousTime = undefined;
      targetTurn = targetPitch = 0;
      turn = pitch = 0;
      gazeTurn = gazePitch = 0;
      if (isDefined(frame)) {
        view.cancelAnimationFrame(frame);
        frame = undefined;
      }
      avatar.removeAttribute(FOLLOWING_POINTER_ATTRIBUTE);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') {
        resetPose();
        return;
      }
      pointer = { x: event.clientX, y: event.clientY };
      schedulePose();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!isDefined(event.relatedTarget)) {
        resetPose();
      }
    };

    view.addEventListener('pointermove', onPointerMove, { passive: true });
    view.addEventListener('pointerout', onPointerOut);
    view.addEventListener('blur', resetPose);
    view.addEventListener('resize', schedulePose);
    view.addEventListener('scroll', schedulePose, true);
    return () => {
      view.removeEventListener('pointermove', onPointerMove);
      view.removeEventListener('pointerout', onPointerOut);
      view.removeEventListener('blur', resetPose);
      view.removeEventListener('resize', schedulePose);
      view.removeEventListener('scroll', schedulePose, true);
      resetPose();
      avatar.style.removeProperty('--assistant-avatar-pointer-turn');
      avatar.style.removeProperty('--assistant-avatar-pointer-pitch');
      avatar.style.removeProperty('--assistant-avatar-gaze-turn');
      avatar.style.removeProperty('--assistant-avatar-gaze-pitch');
    };
  }, [avatar]);

  return null;
};
